// lib/rate-limiter.ts — MongoDB-backed atomic rate limiter (rate_limits collection with TTL index,
// explicit timestamp checks independent of TTL deletion, E11000 upsert retry, and degraded in-memory fallback)
import type { Collection, Db } from 'mongodb';
import { connectToDatabase } from './repository/db';

export const RATE_LIMITS_COLLECTION = 'rate_limits';

export const MAX_FAILED_ATTEMPTS = 5;
export const BASE_LOCKOUT_MS = 60 * 1000; // 60 seconds
const ESCALATING_MULTIPLIERS = [1, 2, 5, 15, 60]; // 60s, 120s, 300s, 900s, 3600s
const RECORD_TTL_MS = 24 * 60 * 60 * 1000; // 24h record retention window

// Per-IP ceiling for failed student login attempts across usernames.
// Raised to 300 / 10 minutes so a 50-student classroom behind one NAT IP is never locked out;
// the per-username escalating lockout (5 consecutive failures -> 60s) is the primary defense.
export const MAX_STUDENT_LOGIN_PER_IP = 300;
export const STUDENT_LOGIN_IP_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
export const STUDENT_LOGIN_IP_LOCKOUT_MS = 10 * 60 * 1000; // 10 minutes

// Attempt creation IP tier (allows school computer labs on shared NAT IP without false blocking)
export const MAX_ATTEMPTS_PER_IP = 250;
export const IP_ATTEMPT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
export const IP_LOCKOUT_MS = 10 * 60 * 1000; // 10 minutes lockout

// Duplicate-key (E11000) retry policy for concurrent first-time upserts on the same key
const MAX_DUPLICATE_KEY_RETRIES = 8;

// Write-failure policy: degraded in-memory fallback (fail-open from DB outage without dropping brute-force protection)
export const RATE_LIMIT_WRITE_FAILURE_POLICY = 'degraded-memory-fallback' as const;
const MAX_FALLBACK_ENTRIES = 10_000;

export interface RateLimitDocument {
  key: string;
  kind: 'passcode' | 'student_login_user' | 'student_login_ip' | 'attempt_ip';
  failedAttempts?: number;
  count?: number;
  lockCount?: number;
  lockedUntil?: Date | null;
  windowStartAt?: Date | null;
  windowResetAt?: Date | null;
  lastAttemptAt: Date;
  expireAt: Date;
  createdAt: Date;
}

export interface RateLimitCheckResult {
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
  degraded?: boolean;
}

export interface RateLimitAttemptResult {
  allowed: boolean;
  locked: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
  degraded?: boolean;
}

type CollectionProvider = () => Promise<Collection<RateLimitDocument>>;
let customCollectionProviderForTest: CollectionProvider | null = null;

// Bounded in-process fallback store used ONLY when MongoDB rate_limits read/write fails.
const degradedFallbackStore = new Map<string, RateLimitDocument>();

const ensuredIndexDbs = new Set<string>();
const pendingIndexPromises = new Map<string, Promise<void>>();

/**
 * Internal test hook to inject a failing/mock rate_limits collection in verification scripts.
 * Never exposed to HTTP endpoints. Pass null to restore normal MongoDB collection access.
 */
export function _setRateLimitCollectionProviderForTest(
  provider: CollectionProvider | null
): void {
  customCollectionProviderForTest = provider;
}

export function _clearDegradedFallbackStoreForTest(): void {
  degradedFallbackStore.clear();
}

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

export function isDuplicateKeyError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const mongoErr = err as {
    code?: number;
    codeName?: string;
    message?: string;
    writeErrors?: Array<{ code?: number }>;
  };
  if (mongoErr.code === 11000 || mongoErr.codeName === 'DuplicateKey') return true;
  if (Array.isArray(mongoErr.writeErrors) && mongoErr.writeErrors.some((w) => w?.code === 11000)) {
    return true;
  }
  if (typeof mongoErr.message === 'string' && /E11000\b/i.test(mongoErr.message)) {
    return true;
  }
  return false;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function atomicUpsertWithRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = MAX_DUPLICATE_KEY_RETRIES
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err: unknown) {
      if (isDuplicateKeyError(err) && attempt < maxRetries) {
        attempt += 1;
        // First retry runs immediately; subsequent retries add brief jitter to resolve high concurrency
        if (attempt > 1) {
          const jitterMs = Math.min(25, 3 * attempt + Math.floor(Math.random() * 6));
          await sleep(jitterMs);
        }
        continue;
      }
      throw err;
    }
  }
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
  if (customCollectionProviderForTest) {
    return customCollectionProviderForTest();
  }
  const { db } = await connectToDatabase();
  await ensureRateLimitIndexes(db);
  return db.collection<RateLimitDocument>(RATE_LIMITS_COLLECTION);
}

function getLockoutDuration(lockCount: number): number {
  const index = Math.min(Math.max(0, lockCount), ESCALATING_MULTIPLIERS.length - 1);
  return BASE_LOCKOUT_MS * ESCALATING_MULTIPLIERS[index];
}

function toMs(d?: Date | string | number | null): number | null {
  if (d === null || d === undefined) return null;
  if (d instanceof Date) {
    const t = d.getTime();
    return Number.isNaN(t) ? null : t;
  }
  const parsed = new Date(d).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

/**
 * Explicitly checks whether a document has passed its expireAt timestamp,
 * without waiting for MongoDB's background TTL monitor to delete it.
 */
function isRecordExpired(record: RateLimitDocument, nowMs: number): boolean {
  const expireAtMs = toMs(record.expireAt);
  return expireAtMs !== null && expireAtMs <= nowMs;
}

/**
 * Explicitly checks whether a fixed window has elapsed based on expireAt,
 * windowStartAt + windowMs, windowResetAt, or createdAt + windowMs.
 */
function isFixedWindowExpired(
  record: RateLimitDocument,
  nowMs: number,
  windowMs: number
): boolean {
  if (isRecordExpired(record, nowMs)) return true;

  const windowStartMs = toMs(record.windowStartAt);
  if (windowStartMs !== null && nowMs - windowStartMs >= windowMs) {
    return true;
  }

  const windowResetMs = toMs(record.windowResetAt);
  if (windowResetMs !== null && windowResetMs <= nowMs) {
    return true;
  }

  if (windowStartMs === null && windowResetMs === null) {
    const createdMs = toMs(record.createdAt);
    if (createdMs !== null && nowMs - createdMs >= windowMs) {
      return true;
    }
  }

  return false;
}

function isEscalatingWindowExpired(record: RateLimitDocument, nowMs: number): boolean {
  if (isRecordExpired(record, nowMs)) return true;
  const windowStartMs = toMs(record.windowStartAt);
  if (windowStartMs !== null && nowMs - windowStartMs >= RECORD_TTL_MS) {
    return true;
  }
  return false;
}

function pruneFallbackStore(nowMs: number): void {
  if (degradedFallbackStore.size < MAX_FALLBACK_ENTRIES) return;
  for (const [k, doc] of degradedFallbackStore.entries()) {
    if (isRecordExpired(doc, nowMs)) {
      degradedFallbackStore.delete(k);
    }
  }
  if (degradedFallbackStore.size >= MAX_FALLBACK_ENTRIES) {
    const firstKey = degradedFallbackStore.keys().next().value;
    if (firstKey !== undefined) degradedFallbackStore.delete(firstKey);
  }
}

function logRateLimitFallback(operation: string, key: string, err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  const code =
    err && typeof err === 'object' && 'code' in err
      ? (err as { code?: unknown }).code
      : undefined;
  console.warn(
    `[rate-limiter] ${operation} failed on MongoDB (policy=${RATE_LIMIT_WRITE_FAILURE_POLICY}, key=${key}, code=${code ?? 'unknown'}): ${msg}`
  );
}

// --- IN-MEMORY DEGRADED FALLBACK OPERATIONS (used only when MongoDB fails) ---

function checkEscalatingFallback(key: string, nowMs: number): RateLimitCheckResult {
  const record = degradedFallbackStore.get(key);
  if (!record || isEscalatingWindowExpired(record, nowMs)) {
    if (record) degradedFallbackStore.delete(key);
    return {
      allowed: true,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
      retryAfterSeconds: 0,
      degraded: true,
    };
  }

  const lockedUntilMs = toMs(record.lockedUntil);
  if (lockedUntilMs !== null && lockedUntilMs > nowMs) {
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 1000)),
      degraded: true,
    };
  }

  if (lockedUntilMs !== null && lockedUntilMs <= nowMs) {
    return {
      allowed: true,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
      retryAfterSeconds: 0,
      degraded: true,
    };
  }

  const failed = record.failedAttempts ?? 0;
  const remainingAttempts = Math.max(0, MAX_FAILED_ATTEMPTS - failed);
  return {
    allowed: remainingAttempts > 0,
    remainingAttempts,
    retryAfterSeconds: 0,
    degraded: true,
  };
}

function recordEscalatingFallback(
  key: string,
  kind: 'passcode' | 'student_login_user',
  nowMs: number
): RateLimitAttemptResult {
  pruneFallbackStore(nowMs);
  const now = new Date(nowMs);
  let record = degradedFallbackStore.get(key);

  if (record && isEscalatingWindowExpired(record, nowMs)) {
    degradedFallbackStore.delete(key);
    record = undefined;
  }

  const existingLockMs = record ? toMs(record.lockedUntil) : null;
  if (existingLockMs !== null && existingLockMs > nowMs) {
    return {
      allowed: false,
      locked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((existingLockMs - nowMs) / 1000)),
      remainingAttempts: 0,
      degraded: true,
    };
  }

  if (!record) {
    record = {
      key,
      kind,
      failedAttempts: 0,
      lockCount: 0,
      lockedUntil: null,
      windowStartAt: now,
      lastAttemptAt: now,
      expireAt: new Date(nowMs + RECORD_TTL_MS),
      createdAt: now,
    };
  } else if (existingLockMs !== null && existingLockMs <= nowMs) {
    record.failedAttempts = 0;
    record.lockedUntil = null;
    record.windowStartAt = now;
  }

  record.failedAttempts = (record.failedAttempts ?? 0) + 1;
  record.lastAttemptAt = now;
  record.expireAt = new Date(nowMs + RECORD_TTL_MS);

  if (record.failedAttempts >= MAX_FAILED_ATTEMPTS) {
    const lockDuration = getLockoutDuration(record.lockCount ?? 0);
    const lockUntil = new Date(nowMs + lockDuration);
    record.lockedUntil = lockUntil;
    record.lockCount = (record.lockCount ?? 0) + 1;
    record.expireAt = new Date(Math.max(nowMs + RECORD_TTL_MS, lockUntil.getTime() + 60 * 1000));
    degradedFallbackStore.set(key, record);
    return {
      allowed: false,
      locked: true,
      retryAfterSeconds: Math.max(1, Math.ceil(lockDuration / 1000)),
      remainingAttempts: 0,
      degraded: true,
    };
  }

  degradedFallbackStore.set(key, record);
  return {
    allowed: true,
    locked: false,
    retryAfterSeconds: 0,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - record.failedAttempts),
    degraded: true,
  };
}

function checkFixedWindowFallback(
  key: string,
  maxAttempts: number,
  windowMs: number,
  lockoutMs: number,
  nowMs: number
): RateLimitCheckResult {
  const record = degradedFallbackStore.get(key);
  if (!record) {
    return {
      allowed: true,
      remainingAttempts: maxAttempts,
      retryAfterSeconds: 0,
      degraded: true,
    };
  }

  const lockedUntilMs = toMs(record.lockedUntil);
  if (lockedUntilMs !== null && lockedUntilMs > nowMs) {
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 1000)),
      degraded: true,
    };
  }

  if (
    (lockedUntilMs !== null && lockedUntilMs <= nowMs) ||
    isFixedWindowExpired(record, nowMs, windowMs)
  ) {
    degradedFallbackStore.delete(key);
    return {
      allowed: true,
      remainingAttempts: maxAttempts,
      retryAfterSeconds: 0,
      degraded: true,
    };
  }

  const count = record.count ?? 0;
  if (count >= maxAttempts) {
    const lockUntil = new Date(nowMs + lockoutMs);
    record.lockedUntil = lockUntil;
    record.expireAt = new Date(lockUntil.getTime() + 60 * 1000);
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(lockoutMs / 1000)),
      degraded: true,
    };
  }

  return {
    allowed: true,
    remainingAttempts: Math.max(0, maxAttempts - count),
    retryAfterSeconds: 0,
    degraded: true,
  };
}

function recordFixedWindowFallback(
  key: string,
  kind: 'student_login_ip' | 'attempt_ip',
  maxAttempts: number,
  windowMs: number,
  lockoutMs: number,
  nowMs: number
): { locked: boolean; retryAfterSeconds: number; count: number; degraded: true } {
  pruneFallbackStore(nowMs);
  const now = new Date(nowMs);
  const nextReset = new Date(nowMs + windowMs);
  const baseExpire = new Date(nowMs + Math.max(windowMs, lockoutMs) + 60 * 1000);

  let record = degradedFallbackStore.get(key);
  const lockedUntilMs = record ? toMs(record.lockedUntil) : null;

  if (lockedUntilMs !== null && lockedUntilMs > nowMs) {
    return {
      locked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 1000)),
      count: record?.count ?? maxAttempts,
      degraded: true,
    };
  }

  if (
    !record ||
    (lockedUntilMs !== null && lockedUntilMs <= nowMs) ||
    isFixedWindowExpired(record, nowMs, windowMs)
  ) {
    record = {
      key,
      kind,
      count: 0,
      lockedUntil: null,
      windowStartAt: now,
      windowResetAt: nextReset,
      lastAttemptAt: now,
      expireAt: baseExpire,
      createdAt: now,
    };
  }

  record.count = (record.count ?? 0) + 1;
  record.lastAttemptAt = now;

  if (record.count >= maxAttempts) {
    const lockUntil = new Date(nowMs + lockoutMs);
    record.lockedUntil = lockUntil;
    record.expireAt = new Date(lockUntil.getTime() + 60 * 1000);
    degradedFallbackStore.set(key, record);
    return {
      locked: true,
      retryAfterSeconds: Math.max(1, Math.ceil(lockoutMs / 1000)),
      count: record.count,
      degraded: true,
    };
  }

  degradedFallbackStore.set(key, record);
  return {
    locked: false,
    retryAfterSeconds: 0,
    count: record.count,
    degraded: true,
  };
}

// --- KEY HELPERS ---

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

// --- MONGODB ESCALATING KEY LOGIC (explicit timestamp checks, never relying on TTL deletion) ---

async function checkEscalatingKey(
  col: Collection<RateLimitDocument>,
  key: string,
  nowMs: number = Date.now()
): Promise<RateLimitCheckResult> {
  const record = await col.findOne({ key });
  if (!record) {
    return {
      allowed: true,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
      retryAfterSeconds: 0,
    };
  }

  // Explicit expireAt & windowStartAt check (independent of MongoDB TTL monitor lag)
  if (isEscalatingWindowExpired(record, nowMs)) {
    return {
      allowed: true,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
      retryAfterSeconds: 0,
    };
  }

  const lockedUntilMs = toMs(record.lockedUntil);
  if (lockedUntilMs !== null && lockedUntilMs > nowMs) {
    const retryAfterSeconds = Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 1000));
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds,
    };
  }

  // Previous lock has expired -> allow immediately without waiting for TTL deletion
  if (lockedUntilMs !== null && lockedUntilMs <= nowMs) {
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
  kind: 'passcode' | 'student_login_user',
  nowMs: number = Date.now()
): Promise<RateLimitAttemptResult> {
  const now = new Date(nowMs);
  const nextExpire = new Date(nowMs + RECORD_TTL_MS);
  const windowCutoff = new Date(nowMs - RECORD_TTL_MS);

  // If currently locked and not yet expired (and document not past expireAt), return lock info
  const existing = await col.findOne({ key });
  if (existing && !isEscalatingWindowExpired(existing, nowMs)) {
    const existingLockMs = toMs(existing.lockedUntil);
    if (existingLockMs !== null && existingLockMs > nowMs) {
      return {
        allowed: false,
        locked: true,
        retryAfterSeconds: Math.max(1, Math.ceil((existingLockMs - nowMs) / 1000)),
        remainingAttempts: 0,
      };
    }
  }

  // Atomically reset stale records whose expireAt or windowStartAt has elapsed (independent of TTL deletion)
  await col.updateOne(
    {
      key,
      $or: [
        { expireAt: { $lte: now } },
        { windowStartAt: { $lte: windowCutoff } },
      ],
    },
    {
      $set: {
        failedAttempts: 0,
        lockCount: 0,
        lockedUntil: null,
        windowStartAt: now,
        expireAt: nextExpire,
      },
    }
  );

  // Atomically reset an expired lock cycle so the next failure starts a fresh count from 1
  await col.updateOne(
    { key, lockedUntil: { $ne: null, $lte: now } },
    {
      $set: {
        failedAttempts: 0,
        lockedUntil: null,
        windowStartAt: now,
        expireAt: nextExpire,
      },
    }
  );

  const updated = await atomicUpsertWithRetry(() =>
    col.findOneAndUpdate(
      { key },
      {
        $inc: { failedAttempts: 1 },
        $set: {
          kind,
          lastAttemptAt: now,
          expireAt: nextExpire,
        },
        $setOnInsert: {
          key,
          lockCount: 0,
          lockedUntil: null,
          windowStartAt: now,
          createdAt: now,
        },
      },
      { upsert: true, returnDocument: 'after' }
    )
  );

  const failedAttempts = updated?.failedAttempts ?? 1;
  const updatedLockMs = toMs(updated?.lockedUntil);
  if (updatedLockMs !== null && updatedLockMs > nowMs) {
    return {
      allowed: false,
      locked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((updatedLockMs - nowMs) / 1000)),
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

    const effectiveLockMs = toMs(lockedDoc?.lockedUntil) ?? lockUntil.getTime();
    return {
      allowed: false,
      locked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((effectiveLockMs - nowMs) / 1000)),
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

// --- MONGODB FIXED WINDOW LOGIC (explicit windowStartAt + expireAt checks) ---

async function checkFixedWindowKey(
  col: Collection<RateLimitDocument>,
  key: string,
  maxAttempts: number,
  windowMs: number,
  lockoutMs: number,
  nowMs: number = Date.now()
): Promise<RateLimitCheckResult> {
  const record = await col.findOne({ key });
  if (!record) {
    return {
      allowed: true,
      remainingAttempts: maxAttempts,
      retryAfterSeconds: 0,
    };
  }

  // Explicit expireAt check (never rely on MongoDB TTL cleanup)
  if (isRecordExpired(record, nowMs)) {
    return {
      allowed: true,
      remainingAttempts: maxAttempts,
      retryAfterSeconds: 0,
    };
  }

  const lockedUntilMs = toMs(record.lockedUntil);
  if (lockedUntilMs !== null && lockedUntilMs > nowMs) {
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 1000)),
    };
  }

  // Expired lockout or expired window -> immediately allow without waiting for TTL deletion
  if (
    (lockedUntilMs !== null && lockedUntilMs <= nowMs) ||
    isFixedWindowExpired(record, nowMs, windowMs)
  ) {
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
  lockoutMs: number,
  nowMs: number = Date.now()
): Promise<{
  locked: boolean;
  retryAfterSeconds: number;
  count: number;
  degraded?: boolean;
}> {
  const now = new Date(nowMs);
  const windowCutoff = new Date(nowMs - windowMs);
  const nextReset = new Date(nowMs + windowMs);
  const baseExpire = new Date(nowMs + Math.max(windowMs, lockoutMs) + 60 * 1000);

  // Atomically reset expired doc / expired windowStartAt / expired windowResetAt / expired lockout
  await col.updateOne(
    {
      key,
      $and: [
        { $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }] },
        {
          $or: [
            { expireAt: { $lte: now } },
            { windowStartAt: { $lte: windowCutoff } },
            { windowResetAt: { $lte: now } },
            { lockedUntil: { $ne: null, $lte: now } },
          ],
        },
      ],
    },
    {
      $set: {
        count: 0,
        lockedUntil: null,
        windowStartAt: now,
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
          windowStartAt: now,
          windowResetAt: nextReset,
          expireAt: baseExpire,
          createdAt: now,
        },
      },
      { upsert: true, returnDocument: 'after' }
    )
  );

  const count = doc?.count ?? 1;
  const docLockMs = toMs(doc?.lockedUntil);
  if (docLockMs !== null && docLockMs > nowMs) {
    return {
      locked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((docLockMs - nowMs) / 1000)),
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
    const effectiveUntilMs = toMs(lockedDoc?.lockedUntil) ?? lockUntil.getTime();
    return {
      locked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((effectiveUntilMs - nowMs) / 1000)),
      count,
    };
  }

  return {
    locked: false,
    retryAfterSeconds: 0,
    count,
  };
}

// --- PASSCODE RATE LIMITER (userId + testId for signed-in users, IP + testId for guests) ---

export async function checkPasscodeRateLimit(
  ip: string,
  testId: string,
  userId?: string | null,
  nowMs: number = Date.now()
): Promise<RateLimitCheckResult> {
  const key = getRateLimitKey(ip, testId, userId);
  try {
    const col = await getRateLimitsCollection();
    return await checkEscalatingKey(col, key, nowMs);
  } catch (err) {
    logRateLimitFallback('checkPasscodeRateLimit', key, err);
    return checkEscalatingFallback(key, nowMs);
  }
}

export async function recordPasscodeAttempt(
  ip: string,
  testId: string,
  success: boolean,
  userId?: string | null,
  nowMs: number = Date.now()
): Promise<RateLimitAttemptResult> {
  const key = getRateLimitKey(ip, testId, userId);

  if (success) {
    degradedFallbackStore.delete(key);
    try {
      const col = await getRateLimitsCollection();
      await col.deleteOne({ key });
      return {
        allowed: true,
        locked: false,
        retryAfterSeconds: 0,
        remainingAttempts: MAX_FAILED_ATTEMPTS,
      };
    } catch (err) {
      logRateLimitFallback('recordPasscodeAttempt(success)', key, err);
      return {
        allowed: true,
        locked: false,
        retryAfterSeconds: 0,
        remainingAttempts: MAX_FAILED_ATTEMPTS,
        degraded: true,
      };
    }
  }

  try {
    const col = await getRateLimitsCollection();
    return await recordEscalatingFailure(col, key, 'passcode', nowMs);
  } catch (err) {
    logRateLimitFallback('recordPasscodeAttempt(failure)', key, err);
    return recordEscalatingFallback(key, 'passcode', nowMs);
  }
}

export async function resetPasscodeRateLimit(
  ip: string,
  testId: string,
  userId?: string | null
): Promise<void> {
  const key = getRateLimitKey(ip, testId, userId);
  degradedFallbackStore.delete(key);
  try {
    const col = await getRateLimitsCollection();
    await col.deleteOne({ key });
  } catch (err) {
    logRateLimitFallback('resetPasscodeRateLimit', key, err);
  }
}

// --- STUDENT LOGIN RATE LIMITER (Locked by username + 300/10m IP ceiling) ---

export async function checkStudentLoginRateLimit(
  ip: string,
  username: string,
  nowMs: number = Date.now()
): Promise<RateLimitCheckResult> {
  const userKey = getStudentLoginRateLimitKey(ip, username);
  const ipKey = getStudentLoginIpRateLimitKey(ip);

  try {
    const col = await getRateLimitsCollection();
    const [userRes, ipRes] = await Promise.all([
      checkEscalatingKey(col, userKey, nowMs),
      checkFixedWindowKey(
        col,
        ipKey,
        MAX_STUDENT_LOGIN_PER_IP,
        STUDENT_LOGIN_IP_WINDOW_MS,
        STUDENT_LOGIN_IP_LOCKOUT_MS,
        nowMs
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
  } catch (err) {
    logRateLimitFallback('checkStudentLoginRateLimit', userKey, err);
    const userRes = checkEscalatingFallback(userKey, nowMs);
    const ipRes = checkFixedWindowFallback(
      ipKey,
      MAX_STUDENT_LOGIN_PER_IP,
      STUDENT_LOGIN_IP_WINDOW_MS,
      STUDENT_LOGIN_IP_LOCKOUT_MS,
      nowMs
    );
    if (!ipRes.allowed) {
      return {
        allowed: false,
        remainingAttempts: 0,
        retryAfterSeconds: Math.max(ipRes.retryAfterSeconds, userRes.retryAfterSeconds),
        degraded: true,
      };
    }
    return userRes;
  }
}

export async function recordStudentLoginAttempt(
  ip: string,
  username: string,
  success: boolean,
  nowMs: number = Date.now()
): Promise<RateLimitAttemptResult> {
  const userKey = getStudentLoginRateLimitKey(ip, username);

  if (success) {
    degradedFallbackStore.delete(userKey);
    try {
      const col = await getRateLimitsCollection();
      await col.deleteOne({ key: userKey });
      return {
        allowed: true,
        locked: false,
        retryAfterSeconds: 0,
        remainingAttempts: MAX_FAILED_ATTEMPTS,
      };
    } catch (err) {
      logRateLimitFallback('recordStudentLoginAttempt(success)', userKey, err);
      return {
        allowed: true,
        locked: false,
        retryAfterSeconds: 0,
        remainingAttempts: MAX_FAILED_ATTEMPTS,
        degraded: true,
      };
    }
  }

  const ipKey = getStudentLoginIpRateLimitKey(ip);
  let col: Collection<RateLimitDocument> | null = null;
  try {
    col = await getRateLimitsCollection();
  } catch (err) {
    logRateLimitFallback('recordStudentLoginAttempt(connect)', userKey, err);
  }

  let userRes: RateLimitAttemptResult;
  let ipRes: { locked: boolean; retryAfterSeconds: number; count: number; degraded?: boolean };

  if (col) {
    const activeCol = col;
    [userRes, ipRes] = await Promise.all([
      recordEscalatingFailure(activeCol, userKey, 'student_login_user', nowMs).catch((err) => {
        logRateLimitFallback('recordStudentLoginAttempt(user)', userKey, err);
        return recordEscalatingFallback(userKey, 'student_login_user', nowMs);
      }),
      recordFixedWindowHit(
        activeCol,
        ipKey,
        'student_login_ip',
        MAX_STUDENT_LOGIN_PER_IP,
        STUDENT_LOGIN_IP_WINDOW_MS,
        STUDENT_LOGIN_IP_LOCKOUT_MS,
        nowMs
      ).catch((err) => {
        logRateLimitFallback('recordStudentLoginAttempt(ip)', ipKey, err);
        return recordFixedWindowFallback(
          ipKey,
          'student_login_ip',
          MAX_STUDENT_LOGIN_PER_IP,
          STUDENT_LOGIN_IP_WINDOW_MS,
          STUDENT_LOGIN_IP_LOCKOUT_MS,
          nowMs
        );
      }),
    ]);
  } else {
    userRes = recordEscalatingFallback(userKey, 'student_login_user', nowMs);
    ipRes = recordFixedWindowFallback(
      ipKey,
      'student_login_ip',
      MAX_STUDENT_LOGIN_PER_IP,
      STUDENT_LOGIN_IP_WINDOW_MS,
      STUDENT_LOGIN_IP_LOCKOUT_MS,
      nowMs
    );
  }

  const degraded = Boolean(userRes.degraded || ipRes.degraded);
  if (ipRes.locked && !userRes.locked) {
    return {
      allowed: false,
      locked: true,
      retryAfterSeconds: ipRes.retryAfterSeconds,
      remainingAttempts: 0,
      ...(degraded ? { degraded: true } : {}),
    };
  }

  return degraded ? { ...userRes, degraded: true } : userRes;
}

export async function resetStudentLoginRateLimit(
  ip: string,
  username: string
): Promise<void> {
  const userKey = getStudentLoginRateLimitKey(ip, username);
  const keys = [userKey];
  degradedFallbackStore.delete(userKey);
  if (ip && ip.trim()) {
    const ipKey = getStudentLoginIpRateLimitKey(ip);
    keys.push(ipKey);
    degradedFallbackStore.delete(ipKey);
  }
  try {
    const col = await getRateLimitsCollection();
    await col.deleteMany({ key: { $in: keys } });
  } catch (err) {
    logRateLimitFallback('resetStudentLoginRateLimit', userKey, err);
  }
}

// --- ATTEMPT CREATION RATE LIMITER (IP TIER) ---

export async function checkAttemptIpRateLimit(
  ip: string,
  maxAttempts: number = MAX_ATTEMPTS_PER_IP,
  windowMs: number = IP_ATTEMPT_WINDOW_MS,
  nowMs: number = Date.now()
): Promise<RateLimitCheckResult> {
  const key = getAttemptIpRateLimitKey(ip);
  try {
    const col = await getRateLimitsCollection();
    return await checkFixedWindowKey(col, key, maxAttempts, windowMs, IP_LOCKOUT_MS, nowMs);
  } catch (err) {
    logRateLimitFallback('checkAttemptIpRateLimit', key, err);
    return checkFixedWindowFallback(key, maxAttempts, windowMs, IP_LOCKOUT_MS, nowMs);
  }
}

export async function recordAttemptIp(
  ip: string,
  maxAttempts: number = MAX_ATTEMPTS_PER_IP,
  windowMs: number = IP_ATTEMPT_WINDOW_MS,
  nowMs: number = Date.now()
): Promise<void> {
  const key = getAttemptIpRateLimitKey(ip);
  try {
    const col = await getRateLimitsCollection();
    await recordFixedWindowHit(
      col,
      key,
      'attempt_ip',
      maxAttempts,
      windowMs,
      IP_LOCKOUT_MS,
      nowMs
    );
  } catch (err) {
    logRateLimitFallback('recordAttemptIp', key, err);
    recordFixedWindowFallback(key, 'attempt_ip', maxAttempts, windowMs, IP_LOCKOUT_MS, nowMs);
  }
}

export async function resetAttemptIpRateLimit(ip?: string): Promise<void> {
  if (ip && ip.trim()) {
    degradedFallbackStore.delete(getAttemptIpRateLimitKey(ip));
  } else {
    for (const [k, v] of degradedFallbackStore.entries()) {
      if (v.kind === 'attempt_ip') degradedFallbackStore.delete(k);
    }
  }
  try {
    const col = await getRateLimitsCollection();
    if (ip && ip.trim()) {
      await col.deleteOne({ key: getAttemptIpRateLimitKey(ip) });
    } else {
      await col.deleteMany({ kind: 'attempt_ip' });
    }
  } catch (err) {
    logRateLimitFallback('resetAttemptIpRateLimit', ip || 'all', err);
  }
}
