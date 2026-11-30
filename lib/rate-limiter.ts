// lib/rate-limiter.ts — MongoDB-backed atomic rate limiter (rate_limits collection with TTL index)
import type { Collection, Db } from 'mongodb';
import { connectToDatabase } from './repository/db';

export const RATE_LIMITS_COLLECTION = 'rate_limits';

const MAX_FAILED_ATTEMPTS = 5;
const BASE_LOCKOUT_MS = 60 * 1000; // 60 seconds
const ESCALATING_MULTIPLIERS = [1, 2, 5, 15, 60]; // 60s, 120s, 300s, 900s, 3600s
const RECORD_TTL_MS = 24 * 60 * 60 * 1000; // 24h auto-expire via TTL index

// IP ceiling for student login attempts across usernames
const MAX_STUDENT_LOGIN_PER_IP = 30;
const STUDENT_LOGIN_IP_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const STUDENT_LOGIN_IP_LOCKOUT_MS = 10 * 60 * 1000; // 10 minutes

// Attempt creation IP tier (allows school computer labs on shared NAT IP without false blocking)
const MAX_ATTEMPTS_PER_IP = 250;
const IP_ATTEMPT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const IP_LOCKOUT_MS = 10 * 60 * 1000; // 10 minutes lockout

interface RateLimitDocument {
  key: string;
  kind: 'passcode' | 'student_login_user' | 'student_login_ip' | 'attempt_ip';
  failedAttempts?: number;
  count?: number;
  lockCount?: number;
  lockedUntil?: Date | null;
  windowResetAt?: Date | null;
  lastAttemptAt: Date;
  expireAt: Date;
  createdAt: Date;
}

const ensuredIndexDbs = new Set<string>();
const pendingIndexPromises = new Map<string, Promise<void>>();

function isIndexConflictError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const mongoErr = err as { code?: number; codeName?: string };
  return (
    mongoErr.code === 85 ||
    mongoErr.code === 86 ||
    mongoErr.codeName === 'IndexOptionsConflict' ||
    mongoErr.codeName === 'IndexKeySpecsConflict'
  );
}

export async function ensureRateLimitIndexes(dbArg?: Db): Promise<void> {
  const db = dbArg || (await connectToDatabase()).db;
  const dbName = db.databaseName;
  if (ensuredIndexDbs.has(dbName)) return;

  const existingPromise = pendingIndexPromises.get(dbName);
  if (existingPromise) {
    await existingPromise;
    return;
  }

  const work = (async () => {
    const col = db.collection<RateLimitDocument>(RATE_LIMITS_COLLECTION);
    try {
      await col.createIndex(
        { key: 1 },
        { unique: true, name: 'rate_limits_key_unique_idx' }
      );
    } catch (err) {
      if (!isIndexConflictError(err)) throw err;
    }

    try {
      await col.createIndex(
        { expireAt: 1 },
        { expireAfterSeconds: 0, name: 'rate_limits_ttl_idx' }
      );
    } catch (err) {
      if (!isIndexConflictError(err)) throw err;
    }

    ensuredIndexDbs.add(dbName);
  })();

  pendingIndexPromises.set(dbName, work);
  try {
    await work;
  } finally {
    pendingIndexPromises.delete(dbName);
  }
}

async function getRateLimitsCollection(): Promise<Collection<RateLimitDocument>> {
  const { db } = await connectToDatabase();
  await ensureRateLimitIndexes(db);
  return db.collection<RateLimitDocument>(RATE_LIMITS_COLLECTION);
}

function getLockoutDuration(lockCount: number): number {
  const index = Math.min(Math.max(0, lockCount), ESCALATING_MULTIPLIERS.length - 1);
  return BASE_LOCKOUT_MS * ESCALATING_MULTIPLIERS[index];
}

async function atomicUpsertWithRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return await fn();
    }
    throw err;
  }
}

export function getRateLimitKey(
  ip: string,
  testId: string,
  userId?: string | null
): string {
  const cleanTestId = (testId || 'unknown').trim().toLowerCase();
  const cleanUserId = typeof userId === 'string' ? userId.trim().toLowerCase() : '';
  if (cleanUserId && !cleanUserId.startsWith('guest_')) {
    return `user:${cleanUserId}:${cleanTestId}`;
  }
  const cleanIp = (ip || '127.0.0.1').trim().toLowerCase();
  return `ip:${cleanIp}:${cleanTestId}`;
}

export function getStudentLoginRateLimitKey(_ip: string, username: string): string {
  const cleanUser = (username || 'unknown').trim().toLowerCase().replace(/^@/, '');
  return `student-login:user:${cleanUser}`;
}

export function getStudentLoginIpRateLimitKey(ip: string): string {
  const cleanIp = (ip || '127.0.0.1').trim().toLowerCase();
  return `student-login:ip:${cleanIp}`;
}

export function getAttemptIpRateLimitKey(ip: string): string {
  const cleanIp = (ip || '127.0.0.1').trim().toLowerCase();
  return `attempt-ip:${cleanIp}`;
}

async function checkEscalatingKey(
  col: Collection<RateLimitDocument>,
  key: string
): Promise<{
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
}> {
  const record = await col.findOne({ key });
  if (!record) {
    return {
      allowed: true,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
      retryAfterSeconds: 0,
    };
  }

  const nowMs = Date.now();
  if (record.lockedUntil && record.lockedUntil.getTime() > nowMs) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((record.lockedUntil.getTime() - nowMs) / 1000)
    );
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds,
    };
  }

  // Previous lock has expired -> next failure starts a fresh cycle
  if (record.lockedUntil && record.lockedUntil.getTime() <= nowMs) {
    return {
      allowed: true,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
      retryAfterSeconds: 0,
    };
  }

  const failed = record.failedAttempts ?? 0;
  const remainingAttempts = Math.max(0, MAX_FAILED_ATTEMPTS - failed);
  return {
    allowed: remainingAttempts > 0,
    remainingAttempts,
    retryAfterSeconds: 0,
  };
}

async function recordEscalatingFailure(
  col: Collection<RateLimitDocument>,
  key: string,
  kind: 'passcode' | 'student_login_user'
): Promise<{
  allowed: boolean;
  locked: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
}> {
  const nowMs = Date.now();
  const now = new Date(nowMs);

  // If currently locked and not yet expired, return lock info without advancing cycle
  const existing = await col.findOne({ key });
  if (existing?.lockedUntil && existing.lockedUntil.getTime() > nowMs) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.lockedUntil.getTime() - nowMs) / 1000)
    );
    return {
      allowed: false,
      locked: true,
      retryAfterSeconds,
      remainingAttempts: 0,
    };
  }

  // Reset expired lock cycle atomically before incrementing
  await col.updateOne(
    { key, lockedUntil: { $ne: null, $lte: now } },
    { $set: { failedAttempts: 0, lockedUntil: null } }
  );

  const expireAt = new Date(nowMs + RECORD_TTL_MS);
  const updated = await atomicUpsertWithRetry(() =>
    col.findOneAndUpdate(
      { key },
      {
        $inc: { failedAttempts: 1 },
        $set: {
          kind,
          lastAttemptAt: now,
          expireAt,
        },
        $setOnInsert: {
          key,
          lockCount: 0,
          lockedUntil: null,
          createdAt: now,
        },
      },
      { upsert: true, returnDocument: 'after' }
    )
  );

  const failedAttempts = updated?.failedAttempts ?? 1;
  if (updated?.lockedUntil && updated.lockedUntil.getTime() > nowMs) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((updated.lockedUntil.getTime() - nowMs) / 1000)
    );
    return {
      allowed: false,
      locked: true,
      retryAfterSeconds,
      remainingAttempts: 0,
    };
  }

  if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
    const lockDuration = getLockoutDuration(updated?.lockCount ?? 0);
    const lockUntil = new Date(nowMs + lockDuration);
    const lockExpireAt = new Date(
      Math.max(nowMs + RECORD_TTL_MS, lockUntil.getTime() + 60 * 1000)
    );

    const lockedDoc = await col.findOneAndUpdate(
      { key, $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }] },
      {
        $set: {
          lockedUntil: lockUntil,
          expireAt: lockExpireAt,
        },
        $inc: { lockCount: 1 },
      },
      { returnDocument: 'after' }
    );

    const effectiveLockUntil = lockedDoc?.lockedUntil || lockUntil;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((effectiveLockUntil.getTime() - nowMs) / 1000)
    );

    return {
      allowed: false,
      locked: true,
      retryAfterSeconds,
      remainingAttempts: 0,
    };
  }

  return {
    allowed: true,
    locked: false,
    retryAfterSeconds: 0,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - failedAttempts),
  };
}

// --- PASSCODE RATE LIMITER (userId + testId for signed-in users, IP + testId for guests) ---

export async function checkPasscodeRateLimit(
  ip: string,
  testId: string,
  userId?: string | null
): Promise<{
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
}> {
  const col = await getRateLimitsCollection();
  const key = getRateLimitKey(ip, testId, userId);
  return checkEscalatingKey(col, key);
}

export async function recordPasscodeAttempt(
  ip: string,
  testId: string,
  success: boolean,
  userId?: string | null
): Promise<{
  allowed: boolean;
  locked: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
}> {
  const col = await getRateLimitsCollection();
  const key = getRateLimitKey(ip, testId, userId);

  if (success) {
    await col.deleteOne({ key });
    return {
      allowed: true,
      locked: false,
      retryAfterSeconds: 0,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
    };
  }

  return recordEscalatingFailure(col, key, 'passcode');
}

export async function resetPasscodeRateLimit(
  ip: string,
  testId: string,
  userId?: string | null
): Promise<void> {
  const col = await getRateLimitsCollection();
  const key = getRateLimitKey(ip, testId, userId);
  await col.deleteOne({ key });
}

// --- STUDENT LOGIN RATE LIMITER (Locked by username + IP ceiling) ---

async function checkFixedWindowKey(
  col: Collection<RateLimitDocument>,
  key: string,
  maxAttempts: number,
  lockoutMs: number
): Promise<{
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
}> {
  const record = await col.findOne({ key });
  if (!record) {
    return {
      allowed: true,
      remainingAttempts: maxAttempts,
      retryAfterSeconds: 0,
    };
  }

  const nowMs = Date.now();
  if (record.lockedUntil && record.lockedUntil.getTime() > nowMs) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((record.lockedUntil.getTime() - nowMs) / 1000)
    );
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds,
    };
  }

  if (record.windowResetAt && record.windowResetAt.getTime() <= nowMs) {
    return {
      allowed: true,
      remainingAttempts: maxAttempts,
      retryAfterSeconds: 0,
    };
  }

  const count = record.count ?? 0;
  if (count >= maxAttempts) {
    const lockUntil = new Date(nowMs + lockoutMs);
    await col.updateOne(
      { key, $or: [{ lockedUntil: null }, { lockedUntil: { $lte: new Date(nowMs) } }] },
      {
        $set: {
          lockedUntil: lockUntil,
          expireAt: new Date(lockUntil.getTime() + 60 * 1000),
        },
      }
    );
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(lockoutMs / 1000)),
    };
  }

  return {
    allowed: true,
    remainingAttempts: Math.max(0, maxAttempts - count),
    retryAfterSeconds: 0,
  };
}

async function recordFixedWindowHit(
  col: Collection<RateLimitDocument>,
  key: string,
  kind: 'student_login_ip' | 'attempt_ip',
  maxAttempts: number,
  windowMs: number,
  lockoutMs: number
): Promise<{
  locked: boolean;
  retryAfterSeconds: number;
  count: number;
}> {
  const nowMs = Date.now();
  const now = new Date(nowMs);
  const nextReset = new Date(nowMs + windowMs);
  const baseExpire = new Date(nowMs + Math.max(windowMs, lockoutMs) + 60 * 1000);

  // Reset expired window when not currently locked
  await col.updateOne(
    {
      key,
      windowResetAt: { $lte: now },
      $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }],
    },
    {
      $set: {
        count: 0,
        lockedUntil: null,
        windowResetAt: nextReset,
        expireAt: baseExpire,
      },
    }
  );

  const doc = await atomicUpsertWithRetry(() =>
    col.findOneAndUpdate(
      { key },
      {
        $inc: { count: 1 },
        $set: {
          kind,
          lastAttemptAt: now,
        },
        $setOnInsert: {
          key,
          lockedUntil: null,
          windowResetAt: nextReset,
          expireAt: baseExpire,
          createdAt: now,
        },
      },
      { upsert: true, returnDocument: 'after' }
    )
  );

  const count = doc?.count ?? 1;
  if (doc?.lockedUntil && doc.lockedUntil.getTime() > nowMs) {
    return {
      locked: true,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((doc.lockedUntil.getTime() - nowMs) / 1000)
      ),
      count,
    };
  }

  if (count >= maxAttempts) {
    const lockUntil = new Date(nowMs + lockoutMs);
    const lockedDoc = await col.findOneAndUpdate(
      { key, $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }] },
      {
        $set: {
          lockedUntil: lockUntil,
          expireAt: new Date(lockUntil.getTime() + 60 * 1000),
        },
      },
      { returnDocument: 'after' }
    );
    const effectiveUntil = lockedDoc?.lockedUntil || lockUntil;
    return {
      locked: true,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((effectiveUntil.getTime() - nowMs) / 1000)
      ),
      count,
    };
  }

  return {
    locked: false,
    retryAfterSeconds: 0,
    count,
  };
}

export async function checkStudentLoginRateLimit(
  ip: string,
  username: string
): Promise<{
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
}> {
  const col = await getRateLimitsCollection();
  const userKey = getStudentLoginRateLimitKey(ip, username);
  const ipKey = getStudentLoginIpRateLimitKey(ip);

  const [userRes, ipRes] = await Promise.all([
    checkEscalatingKey(col, userKey),
    checkFixedWindowKey(
      col,
      ipKey,
      MAX_STUDENT_LOGIN_PER_IP,
      STUDENT_LOGIN_IP_LOCKOUT_MS
    ),
  ]);

  if (!ipRes.allowed) {
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds: Math.max(ipRes.retryAfterSeconds, userRes.retryAfterSeconds),
    };
  }

  return userRes;
}

export async function recordStudentLoginAttempt(
  ip: string,
  username: string,
  success: boolean
): Promise<{
  allowed: boolean;
  locked: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
}> {
  const col = await getRateLimitsCollection();
  const userKey = getStudentLoginRateLimitKey(ip, username);

  if (success) {
    await col.deleteOne({ key: userKey });
    return {
      allowed: true,
      locked: false,
      retryAfterSeconds: 0,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
    };
  }

  const ipKey = getStudentLoginIpRateLimitKey(ip);
  const [userRes, ipRes] = await Promise.all([
    recordEscalatingFailure(col, userKey, 'student_login_user'),
    recordFixedWindowHit(
      col,
      ipKey,
      'student_login_ip',
      MAX_STUDENT_LOGIN_PER_IP,
      STUDENT_LOGIN_IP_WINDOW_MS,
      STUDENT_LOGIN_IP_LOCKOUT_MS
    ),
  ]);

  if (ipRes.locked && !userRes.locked) {
    return {
      allowed: false,
      locked: true,
      retryAfterSeconds: ipRes.retryAfterSeconds,
      remainingAttempts: 0,
    };
  }

  return userRes;
}

export async function resetStudentLoginRateLimit(
  ip: string,
  username: string
): Promise<void> {
  const col = await getRateLimitsCollection();
  const keys = [getStudentLoginRateLimitKey(ip, username)];
  if (ip && ip.trim()) {
    keys.push(getStudentLoginIpRateLimitKey(ip));
  }
  await col.deleteMany({ key: { $in: keys } });
}

// --- ATTEMPT CREATION RATE LIMITER (IP TIER) ---

export async function checkAttemptIpRateLimit(
  ip: string,
  maxAttempts: number = MAX_ATTEMPTS_PER_IP,
  _windowMs: number = IP_ATTEMPT_WINDOW_MS
): Promise<{
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
}> {
  const col = await getRateLimitsCollection();
  const key = getAttemptIpRateLimitKey(ip);
  return checkFixedWindowKey(col, key, maxAttempts, IP_LOCKOUT_MS);
}

export async function recordAttemptIp(
  ip: string,
  maxAttempts: number = MAX_ATTEMPTS_PER_IP,
  windowMs: number = IP_ATTEMPT_WINDOW_MS
): Promise<void> {
  const col = await getRateLimitsCollection();
  const key = getAttemptIpRateLimitKey(ip);
  await recordFixedWindowHit(
    col,
    key,
    'attempt_ip',
    maxAttempts,
    windowMs,
    IP_LOCKOUT_MS
  );
}

export async function resetAttemptIpRateLimit(ip?: string): Promise<void> {
  const col = await getRateLimitsCollection();
  if (ip && ip.trim()) {
    await col.deleteOne({ key: getAttemptIpRateLimitKey(ip) });
  } else {
    await col.deleteMany({ kind: 'attempt_ip' });
  }
}
