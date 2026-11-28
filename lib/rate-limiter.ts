// lib/rate-limiter.ts — Rate limiter for passcode access attempts (userId + testId for signed-in users, IP + testId for guests)
interface RateLimitRecord {
  failedAttempts: number;
  lockedUntil: number | null; // timestamp ms
  lockCount: number; // number of times locked, for escalating penalties
  lastAttemptAt: number;
}

const memoryStore = new Map<string, RateLimitRecord>();

const MAX_FAILED_ATTEMPTS = 5;
const BASE_LOCKOUT_MS = 60 * 1000; // 60 seconds
const ESCALATING_MULTIPLIERS = [1, 2, 5, 15, 60]; // 60s, 120s, 300s, 900s, 3600s
const RECORD_TTL_MS = 24 * 60 * 60 * 1000; // 24h clean up

function getLockoutDuration(lockCount: number): number {
  const index = Math.min(lockCount, ESCALATING_MULTIPLIERS.length - 1);
  return BASE_LOCKOUT_MS * ESCALATING_MULTIPLIERS[index];
}

function cleanExpiredRecords(): void {
  const now = Date.now();
  for (const [key, record] of memoryStore.entries()) {
    if (now - record.lastAttemptAt > RECORD_TTL_MS) {
      memoryStore.delete(key);
    }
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

export function checkPasscodeRateLimit(
  ip: string,
  testId: string,
  userId?: string | null
): {
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
} {
  cleanExpiredRecords();
  const key = getRateLimitKey(ip, testId, userId);
  const record = memoryStore.get(key);

  if (!record) {
    return {
      allowed: true,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
      retryAfterSeconds: 0
    };
  }

  const now = Date.now();

  // If currently locked
  if (record.lockedUntil && record.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds
    };
  }

  // Lock has expired, allow attempt
  const remainingAttempts = Math.max(0, MAX_FAILED_ATTEMPTS - record.failedAttempts);
  return {
    allowed: true,
    remainingAttempts,
    retryAfterSeconds: 0
  };
}

export function recordPasscodeAttempt(
  ip: string,
  testId: string,
  success: boolean,
  userId?: string | null
): {
  allowed: boolean;
  locked: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
} {
  const key = getRateLimitKey(ip, testId, userId);
  const now = Date.now();
  let record = memoryStore.get(key);

  if (success) {
    // Reset on successful entry
    memoryStore.delete(key);
    return {
      allowed: true,
      locked: false,
      retryAfterSeconds: 0,
      remainingAttempts: MAX_FAILED_ATTEMPTS
    };
  }

  if (!record) {
    record = {
      failedAttempts: 0,
      lockedUntil: null,
      lockCount: 0,
      lastAttemptAt: now
    };
    memoryStore.set(key, record);
  }

  // If previously locked and lock expired, reset failed attempts counter for new cycle
  if (record.lockedUntil && record.lockedUntil <= now) {
    record.failedAttempts = 0;
    record.lockedUntil = null;
  }

  record.failedAttempts += 1;
  record.lastAttemptAt = now;

  if (record.failedAttempts >= MAX_FAILED_ATTEMPTS) {
    const lockDuration = getLockoutDuration(record.lockCount);
    record.lockedUntil = now + lockDuration;
    record.lockCount += 1;
    const retryAfterSeconds = Math.ceil(lockDuration / 1000);

    return {
      allowed: false,
      locked: true,
      retryAfterSeconds,
      remainingAttempts: 0
    };
  }

  return {
    allowed: true,
    locked: false,
    retryAfterSeconds: 0,
    remainingAttempts: MAX_FAILED_ATTEMPTS - record.failedAttempts
  };
}

export function resetPasscodeRateLimit(
  ip: string,
  testId: string,
  userId?: string | null
): void {
  const key = getRateLimitKey(ip, testId, userId);
  memoryStore.delete(key);
}

export function getStudentLoginRateLimitKey(ip: string, username: string): string {
  const cleanIp = (ip || '127.0.0.1').trim().toLowerCase();
  const cleanUser = (username || 'unknown').trim().toLowerCase().replace(/^@/, '');
  return `student-login:${cleanIp}:${cleanUser}`;
}

export function checkStudentLoginRateLimit(
  ip: string,
  username: string
): {
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
} {
  cleanExpiredRecords();
  const key = getStudentLoginRateLimitKey(ip, username);
  const record = memoryStore.get(key);

  if (!record) {
    return {
      allowed: true,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
      retryAfterSeconds: 0
    };
  }

  const now = Date.now();

  if (record.lockedUntil && record.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds
    };
  }

  const remainingAttempts = Math.max(0, MAX_FAILED_ATTEMPTS - record.failedAttempts);
  return {
    allowed: true,
    remainingAttempts,
    retryAfterSeconds: 0
  };
}

export function recordStudentLoginAttempt(
  ip: string,
  username: string,
  success: boolean
): {
  allowed: boolean;
  locked: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
} {
  const key = getStudentLoginRateLimitKey(ip, username);
  const now = Date.now();
  let record = memoryStore.get(key);

  if (success) {
    memoryStore.delete(key);
    return {
      allowed: true,
      locked: false,
      retryAfterSeconds: 0,
      remainingAttempts: MAX_FAILED_ATTEMPTS
    };
  }

  if (!record) {
    record = {
      failedAttempts: 0,
      lockedUntil: null,
      lockCount: 0,
      lastAttemptAt: now
    };
    memoryStore.set(key, record);
  }

  if (record.lockedUntil && record.lockedUntil <= now) {
    record.failedAttempts = 0;
    record.lockedUntil = null;
  }

  record.failedAttempts += 1;
  record.lastAttemptAt = now;

  if (record.failedAttempts >= MAX_FAILED_ATTEMPTS) {
    const lockDuration = getLockoutDuration(record.lockCount);
    record.lockedUntil = now + lockDuration;
    record.lockCount += 1;
    const retryAfterSeconds = Math.ceil(lockDuration / 1000);

    return {
      allowed: false,
      locked: true,
      retryAfterSeconds,
      remainingAttempts: 0
    };
  }

  return {
    allowed: true,
    locked: false,
    retryAfterSeconds: 0,
    remainingAttempts: MAX_FAILED_ATTEMPTS - record.failedAttempts
  };
}

export function resetStudentLoginRateLimit(ip: string, username: string): void {
  const key = getStudentLoginRateLimitKey(ip, username);
  memoryStore.delete(key);
}

// --- ATTEMPT CREATION RATE LIMITER (IP TIER) ---
interface IpAttemptRecord {
  timestamps: number[];
  lockedUntil: number | null;
}

const ipAttemptStore = new Map<string, IpAttemptRecord>();
const MAX_ATTEMPTS_PER_IP = 250; // Allow school computer lab (50+ concurrent students on shared NAT IP) without false blocking
const IP_ATTEMPT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const IP_LOCKOUT_MS = 10 * 60 * 1000; // 10 minutes lockout

export function checkAttemptIpRateLimit(
  ip: string,
  maxAttempts: number = MAX_ATTEMPTS_PER_IP,
  windowMs: number = IP_ATTEMPT_WINDOW_MS
): {
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
} {
  const cleanIp = (ip || '127.0.0.1').trim().toLowerCase();
  const now = Date.now();
  const record = ipAttemptStore.get(cleanIp);

  if (!record) {
    return {
      allowed: true,
      remainingAttempts: maxAttempts,
      retryAfterSeconds: 0
    };
  }

  // Check if locked
  if (record.lockedUntil && record.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds
    };
  }

  // Filter timestamps within window
  const activeTimestamps = record.timestamps.filter((ts) => now - ts < windowMs);
  record.timestamps = activeTimestamps;

  if (activeTimestamps.length >= maxAttempts) {
    record.lockedUntil = now + IP_LOCKOUT_MS;
    const retryAfterSeconds = Math.ceil(IP_LOCKOUT_MS / 1000);
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds
    };
  }

  return {
    allowed: true,
    remainingAttempts: Math.max(0, maxAttempts - activeTimestamps.length),
    retryAfterSeconds: 0
  };
}

export function recordAttemptIp(
  ip: string,
  maxAttempts: number = MAX_ATTEMPTS_PER_IP,
  windowMs: number = IP_ATTEMPT_WINDOW_MS
): void {
  const cleanIp = (ip || '127.0.0.1').trim().toLowerCase();
  const now = Date.now();
  let record = ipAttemptStore.get(cleanIp);

  if (!record) {
    record = {
      timestamps: [now],
      lockedUntil: null
    };
    ipAttemptStore.set(cleanIp, record);
    return;
  }

  const activeTimestamps = record.timestamps.filter((ts) => now - ts < windowMs);
  activeTimestamps.push(now);
  record.timestamps = activeTimestamps;

  if (activeTimestamps.length >= maxAttempts) {
    record.lockedUntil = now + IP_LOCKOUT_MS;
  }
}

export function resetAttemptIpRateLimit(ip?: string): void {
  if (ip) {
    ipAttemptStore.delete((ip || '').trim().toLowerCase());
  } else {
    ipAttemptStore.clear();
  }
}

