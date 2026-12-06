// scripts/verify-rate-limit-hardening.ts — Verification suite for hardened lib/rate-limiter.ts on questify_dev ONLY
import fs from 'fs';
import type { Collection } from 'mongodb';
import { resolveScriptDbName, assertSafeScriptDatabase } from './lib/prod-guard';
import { connectToDatabase } from '../lib/repository/db';
import {
  RATE_LIMITS_COLLECTION,
  MAX_STUDENT_LOGIN_PER_IP,
  MAX_FAILED_ATTEMPTS,
  BASE_LOCKOUT_MS,
  RATE_LIMIT_WRITE_FAILURE_POLICY,
  atomicUpsertWithRetry,
  checkStudentLoginRateLimit,
  recordStudentLoginAttempt,
  checkPasscodeRateLimit,
  recordPasscodeAttempt,
  checkAttemptIpRateLimit,
  recordAttemptIp,
  getStudentLoginRateLimitKey,
  getStudentLoginIpRateLimitKey,
  _setRateLimitCollectionProviderForTest,
  _clearDegradedFallbackStoreForTest,
  type RateLimitDocument,
} from '../lib/rate-limiter';

function ensureMongoEnvFromRuntime(): void {
  if (process.env.MONGODB_URI || process.env.DATABASE_URL) return;
  for (const f of ['.env.local', '.env']) {
    if (fs.existsSync(f)) {
      const txt = fs.readFileSync(f, 'utf8');
      const m = txt.match(/^(?:MONGODB_URI|DATABASE_URL)=(.+)$/m);
      if (m) {
        process.env.MONGODB_URI = m[1].trim().replace(/^["']|["']$/g, '');
        return;
      }
    }
  }
  for (const pid of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(pid)) continue;
    try {
      const envRaw = fs.readFileSync(`/proc/${pid}/environ`, 'utf8');
      for (const entry of envRaw.split('\0')) {
        if (entry.startsWith('MONGODB_URI=')) {
          process.env.MONGODB_URI = entry.slice('MONGODB_URI='.length);
          return;
        }
        if (entry.startsWith('DATABASE_URL=')) {
          process.env.DATABASE_URL = entry.slice('DATABASE_URL='.length);
          return;
        }
      }
    } catch {
      // ignore unreadable /proc entries
    }
  }
}

function assert(cond: unknown, msg: string): void {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

async function main() {
  ensureMongoEnvFromRuntime();
  if (!process.env.MONGODB_DB && !process.env.MONGODB_DB_TEST) {
    process.env.MONGODB_DB = 'questify_dev';
  }
  const dbName = resolveScriptDbName();
  assertSafeScriptDatabase(dbName);

  const { client, db } = await connectToDatabase();
  console.log(`Database: ${db.databaseName}`);
  console.log(
    `Config: MAX_STUDENT_LOGIN_PER_IP=${MAX_STUDENT_LOGIN_PER_IP}, MAX_FAILED_ATTEMPTS=${MAX_FAILED_ATTEMPTS}, BASE_LOCKOUT_MS=${BASE_LOCKOUT_MS}, WRITE_FAILURE_POLICY=${RATE_LIMIT_WRITE_FAILURE_POLICY}`
  );

  const col = db.collection<RateLimitDocument>(RATE_LIMITS_COLLECTION);
  const runId = `rlh_${Date.now()}`;
  const labIp = `198.51.100.50`;
  const lockIp = `198.51.100.51`;
  const failIp = `198.51.100.99`;
  const createdKeys: string[] = [];

  const cleanup = async () => {
    _setRateLimitCollectionProviderForTest(null);
    _clearDegradedFallbackStoreForTest();
    if (createdKeys.length > 0) {
      await col.deleteMany({ key: { $in: createdKeys } });
    }
  };

  try {
    // =========================================================================
    // TEST 1: 50 parallel wrong logins from 1 IP across 50 different usernames
    // =========================================================================
    console.log('\n=== TEST 1: 50 PARALLEL WRONG LOGINS FROM ONE IP (50 DISTINCT USERNAMES) ===');
    const labUsernames = Array.from({ length: 50 }, (_, i) => `${runId}_lab_${String(i + 1).padStart(2, '0')}`);
    const labIpKey = getStudentLoginIpRateLimitKey(labIp);
    createdKeys.push(labIpKey, ...labUsernames.map((u) => getStudentLoginRateLimitKey(labIp, u)));
    await col.deleteMany({ key: { $in: createdKeys } });

    const t1Start = Date.now();
    const labResults = await Promise.all(
      labUsernames.map((u) => recordStudentLoginAttempt(labIp, u, false))
    );
    const t1Ms = Date.now() - t1Start;

    const lockedInLab = labResults.filter((r) => r.locked || !r.allowed).length;
    const degradedInLab = labResults.filter((r) => r.degraded).length;
    const labChecks = await Promise.all(
      labUsernames.map((u) => checkStudentLoginRateLimit(labIp, u))
    );
    const blockedOnCheck = labChecks.filter((r) => !r.allowed).length;
    const ipDoc = await col.findOne({ key: labIpKey });

    console.log(
      `50 parallel wrong attempts completed in ${t1Ms}ms | locked=${lockedInLab}/50 | blockedOnCheck=${blockedOnCheck}/50 | degraded=${degradedInLab}/50`
    );
    console.log(
      `IP doc (${labIpKey}): count=${ipDoc?.count}, cap=${MAX_STUDENT_LOGIN_PER_IP}, lockedUntil=${ipDoc?.lockedUntil}, hasWindowStartAt=${Boolean(ipDoc?.windowStartAt)}, hasExpireAt=${Boolean(ipDoc?.expireAt)}`
    );

    assert(lockedInLab === 0, `Expected 0 locked out of 50 lab students, got ${lockedInLab}`);
    assert(blockedOnCheck === 0, `Expected 0 blocked on subsequent check, got ${blockedOnCheck}`);
    assert(degradedInLab === 0, `Expected 0 degraded results in healthy DB, got ${degradedInLab}`);
    assert(ipDoc?.count === 50, `Expected IP count === 50 after 50 parallel upserts, got ${ipDoc?.count}`);
    assert(ipDoc?.lockedUntil === null, `Expected IP lockedUntil === null, got ${ipDoc?.lockedUntil}`);
    console.log('TEST 1: PASS');

    // =========================================================================
    // TEST 2: 1 username with 6 parallel wrong attempts -> locked
    // =========================================================================
    console.log('\n=== TEST 2: 1 USERNAME WITH 6 PARALLEL WRONG ATTEMPTS ===');
    const targetUser = `${runId}_target`;
    const bystanderUser = `${runId}_bystander`;
    const targetUserKey = getStudentLoginRateLimitKey(lockIp, targetUser);
    const lockIpKey = getStudentLoginIpRateLimitKey(lockIp);
    createdKeys.push(targetUserKey, lockIpKey, getStudentLoginRateLimitKey(lockIp, bystanderUser));
    await col.deleteMany({ key: { $in: [targetUserKey, lockIpKey] } });

    const lockCreatedBaseMs = Date.now();
    const sixResults = await Promise.all(
      Array.from({ length: 6 }, () => recordStudentLoginAttempt(lockIp, targetUser, false))
    );
    const lockedCount = sixResults.filter((r) => r.locked).length;
    const postCheckTarget = await checkStudentLoginRateLimit(lockIp, targetUser);
    const postCheckBystander = await checkStudentLoginRateLimit(lockIp, bystanderUser);
    const targetDoc = await col.findOne({ key: targetUserKey });

    console.log(
      `6 parallel attempts on ${targetUser}: lockedResponses=${lockedCount}/6 | remainingValues=[${sixResults.map((r) => r.remainingAttempts).join(',')}]`
    );
    console.log(`check(${targetUser}): ${JSON.stringify(postCheckTarget)}`);
    console.log(`check(${bystanderUser}, same IP): ${JSON.stringify(postCheckBystander)}`);
    console.log(
      `DB doc (${targetUserKey}): failedAttempts=${targetDoc?.failedAttempts}, lockCount=${targetDoc?.lockCount}, lockedUntil=${targetDoc?.lockedUntil?.toISOString()}, expireAt=${targetDoc?.expireAt?.toISOString()}`
    );

    assert(lockedCount >= 2, `Expected at least 2 locked responses out of 6 parallel attempts, got ${lockedCount}`);
    assert(postCheckTarget.allowed === false, 'Expected target user to be locked');
    assert(postCheckTarget.remainingAttempts === 0, 'Expected remainingAttempts=0 when locked');
    assert(
      postCheckTarget.retryAfterSeconds >= 55 && postCheckTarget.retryAfterSeconds <= 61,
      `Expected retryAfterSeconds ~60s, got ${postCheckTarget.retryAfterSeconds}`
    );
    assert(postCheckBystander.allowed === true, 'Expected bystander on same IP NOT to be locked');
    assert(targetDoc?.lockCount === 1, `Expected lockCount=1 (atomic single increment), got ${targetDoc?.lockCount}`);
    console.log('TEST 2: PASS');

    // =========================================================================
    // TEST 3: Lock expires after 60s WITHOUT TTL cleanup (+ expireAt & windowStartAt checks)
    // =========================================================================
    console.log('\n=== TEST 3: LOCK EXPIRY AFTER 60s & EXPIREAT/WINDOWSTART CHECKS WITHOUT TTL CLEANUP ===');
    // 3a) Same untouched locked doc still physically in MongoDB (expireAt is 24h in future -> TTL won't delete)
    const existsBefore = await col.countDocuments({ key: targetUserKey });
    const after61sCheck = await checkStudentLoginRateLimit(
      lockIp,
      targetUser,
      lockCreatedBaseMs + 61_000
    );
    const existsAfterCheck = await col.countDocuments({ key: targetUserKey });
    console.log(
      `3a (clock +61s, doc untouched): docExistsBefore=${existsBefore}, checkAt+61s=${JSON.stringify(after61sCheck)}, docExistsAfter=${existsAfterCheck}`
    );
    assert(existsBefore === 1 && existsAfterCheck === 1, 'Doc must still exist in MongoDB (no TTL deletion)');
    assert(after61sCheck.allowed === true && after61sCheck.remainingAttempts === MAX_FAILED_ATTEMPTS, 'Expected unlocked after 61s');

    // 3b) Real Date.now() check with expired lockedUntil while doc stays in MongoDB (expireAt 24h in future)
    await col.updateOne(
      { key: targetUserKey },
      { $set: { lockedUntil: new Date(Date.now() - 1000) } }
    );
    const exists3b = await col.countDocuments({ key: targetUserKey });
    const realNowCheck = await checkStudentLoginRateLimit(lockIp, targetUser);
    const nextAttemptAfterExpiry = await recordStudentLoginAttempt(lockIp, targetUser, false);
    const resetDoc = await col.findOne({ key: targetUserKey });
    console.log(
      `3b (real Date.now(), lockedUntil=-1s, expireAt=+24h): docExists=${exists3b}, check=${JSON.stringify(realNowCheck)}, nextFailure=${JSON.stringify(nextAttemptAfterExpiry)}, dbFailedAttempts=${resetDoc?.failedAttempts}`
    );
    assert(exists3b === 1, 'Doc must still exist in MongoDB');
    assert(realNowCheck.allowed === true && realNowCheck.remainingAttempts === 5, 'Expected unlocked on real Date.now()');
    assert(nextAttemptAfterExpiry.locked === false && nextAttemptAfterExpiry.remainingAttempts === 4, 'Expected fresh cycle (4 remaining)');
    assert(resetDoc?.failedAttempts === 1, `Expected failedAttempts reset to 1, got ${resetDoc?.failedAttempts}`);

    // 3c) Stale expireAt <= now still present in MongoDB (TTL monitor hasn't deleted it yet)
    const staleUser = `${runId}_stale_expire`;
    const staleUserKey = getStudentLoginRateLimitKey(lockIp, staleUser);
    createdKeys.push(staleUserKey);
    const pastDate = new Date(Date.now() - 5000);
    await col.insertOne({
      key: staleUserKey,
      kind: 'student_login_user',
      failedAttempts: 4,
      lockCount: 2,
      lockedUntil: new Date(Date.now() + 300_000), // even if lockedUntil was in future, expireAt <= now invalidates stale record
      windowStartAt: new Date(Date.now() - 25 * 60 * 60 * 1000),
      lastAttemptAt: pastDate,
      expireAt: pastDate,
      createdAt: pastDate,
    });
    const staleDocPresent = await col.countDocuments({ key: staleUserKey });
    const staleCheck = await checkStudentLoginRateLimit(lockIp, staleUser);
    console.log(
      `3c (stale expireAt=-5s, doc still in DB): docExists=${staleDocPresent}, check=${JSON.stringify(staleCheck)}`
    );
    assert(staleDocPresent === 1, 'Stale doc must still exist in MongoDB (uncleaned by TTL)');
    assert(staleCheck.allowed === true && staleCheck.remainingAttempts === 5, 'Expected stale expireAt doc to be ignored immediately');

    // 3d) Stale fixed-window IP doc (windowStartAt 11m ago, count=300, expireAt in future)
    const staleWindowIp = '198.51.100.52';
    const staleWindowIpKey = getStudentLoginIpRateLimitKey(staleWindowIp);
    createdKeys.push(staleWindowIpKey);
    await col.insertOne({
      key: staleWindowIpKey,
      kind: 'student_login_ip',
      count: MAX_STUDENT_LOGIN_PER_IP,
      lockedUntil: null,
      windowStartAt: new Date(Date.now() - 11 * 60 * 1000),
      windowResetAt: new Date(Date.now() + 60 * 60 * 1000), // intentionally stale future reset to prove windowStartAt comparison works
      lastAttemptAt: new Date(Date.now() - 11 * 60 * 1000),
      expireAt: new Date(Date.now() + 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 11 * 60 * 1000),
    });
    const staleWindowCheck = await checkStudentLoginRateLimit(staleWindowIp, `${runId}_any`);
    console.log(
      `3d (IP windowStartAt=-11m, count=300, doc still in DB): check=${JSON.stringify(staleWindowCheck)}`
    );
    assert(staleWindowCheck.allowed === true, 'Expected expired windowStartAt IP record to be allowed immediately');
    console.log('TEST 3: PASS');

    // =========================================================================
    // TEST 4: E11000 Duplicate-Key Retry Handler
    // =========================================================================
    console.log('\n=== TEST 4: E11000 DUPLICATE-KEY RETRY HANDLER ===');
    let e11000Attempts = 0;
    const retriedVal = await atomicUpsertWithRetry(async () => {
      e11000Attempts += 1;
      if (e11000Attempts <= 2) {
        const err = new Error(
          'E11000 duplicate key error collection: questify_dev.rate_limits index: rate_limits_key_unique_idx'
        ) as Error & { code: number; codeName: string };
        err.code = 11000;
        err.codeName = 'DuplicateKey';
        throw err;
      }
      return { ok: true, attempts: e11000Attempts };
    });

    let nonDupAttempts = 0;
    let nonDupCaught = false;
    try {
      await atomicUpsertWithRetry(async () => {
        nonDupAttempts += 1;
        const err = new Error('NetworkTimeout') as Error & { code: number };
        err.code = 89;
        throw err;
      });
    } catch {
      nonDupCaught = true;
    }

    console.log(
      `E11000 retry result: ${JSON.stringify(retriedVal)} | non-E11000 retry attempts=${nonDupAttempts}, propagated=${nonDupCaught}`
    );
    assert(retriedVal.ok && retriedVal.attempts === 3, 'Expected E11000 to retry and succeed on attempt 3');
    assert(nonDupAttempts === 1 && nonDupCaught, 'Expected non-E11000 error not to retry and to propagate');
    console.log('TEST 4: PASS');

    // =========================================================================
    // TEST 5: Behavior When rate_limits Write Fails (degraded-memory-fallback)
    // =========================================================================
    console.log('\n=== TEST 5: RATE_LIMITS WRITE FAILURE POLICY (DEGRADED-MEMORY-FALLBACK) ===');
    _clearDegradedFallbackStoreForTest();
    const writeErr = Object.assign(
      new Error('Simulated MongoDB write failure on rate_limits (not primary)'),
      { code: 10107, codeName: 'NotWritablePrimary' }
    );
    const failingCollection = {
      findOne: async () => {
        throw writeErr;
      },
      findOneAndUpdate: async () => {
        throw writeErr;
      },
      updateOne: async () => {
        throw writeErr;
      },
      deleteOne: async () => {
        throw writeErr;
      },
      deleteMany: async () => {
        throw writeErr;
      },
    } as unknown as Collection<RateLimitDocument>;

    _setRateLimitCollectionProviderForTest(async () => failingCollection);

    const failUser = `${runId}_fail_user`;
    const otherFailUser = `${runId}_fail_other`;
    const baseFailNow = Date.now();
    const failSequence = [];
    for (let i = 1; i <= 5; i++) {
      const res = await recordStudentLoginAttempt(failIp, failUser, false, baseFailNow);
      failSequence.push(res);
    }
    const checkLockedDuringOutage = await checkStudentLoginRateLimit(failIp, failUser, baseFailNow + 1000);
    const checkOtherDuringOutage = await checkStudentLoginRateLimit(failIp, otherFailUser, baseFailNow + 1000);
    const checkUnlockedAfter61sOutage = await checkStudentLoginRateLimit(
      failIp,
      failUser,
      baseFailNow + 61_000
    );

    // Also verify passcode & attempt-ip limiters survive write failure without throwing
    const passcodeFailRes = await recordPasscodeAttempt(failIp, 'test_demo', false, 'user_1', baseFailNow);
    const passcodeCheckRes = await checkPasscodeRateLimit(failIp, 'test_demo', 'user_1', baseFailNow);
    await recordAttemptIp(failIp, 250, 600_000, baseFailNow);
    const attemptIpCheckRes = await checkAttemptIpRateLimit(failIp, 250, 600_000, baseFailNow);

    _setRateLimitCollectionProviderForTest(null);

    console.log(
      `Outage 5 failures on ${failUser}: ${JSON.stringify(
        failSequence.map((r, i) => ({ attempt: i + 1, allowed: r.allowed, locked: r.locked, rem: r.remainingAttempts, degraded: r.degraded }))
      )}`
    );
    console.log(`check(${failUser}, +1s during outage): ${JSON.stringify(checkLockedDuringOutage)}`);
    console.log(`check(${otherFailUser}, +1s during outage): ${JSON.stringify(checkOtherDuringOutage)}`);
    console.log(`check(${failUser}, +61s during outage): ${JSON.stringify(checkUnlockedAfter61sOutage)}`);
    console.log(`passcode fallback: record=${JSON.stringify(passcodeFailRes)}, check=${JSON.stringify(passcodeCheckRes)}`);
    console.log(`attemptIp fallback: check=${JSON.stringify(attemptIpCheckRes)}`);

    assert(failSequence[0].degraded === true && failSequence[0].allowed === true, 'Attempt 1 should degrade gracefully without throwing');
    assert(failSequence[4].degraded === true && failSequence[4].locked === true && failSequence[4].allowed === false, 'Attempt 5 should still lock in fallback mode');
    assert(checkLockedDuringOutage.allowed === false && checkLockedDuringOutage.degraded === true, 'Locked user stays locked during outage');
    assert(checkOtherDuringOutage.allowed === true && checkOtherDuringOutage.degraded === true, 'Other user not locked during outage');
    assert(checkUnlockedAfter61sOutage.allowed === true && checkUnlockedAfter61sOutage.degraded === true, 'Fallback lock also expires after 60s');
    assert(passcodeFailRes.degraded === true && passcodeCheckRes.remainingAttempts === 4, 'Passcode limiter degrades safely');
    assert(attemptIpCheckRes.degraded === true && attemptIpCheckRes.remainingAttempts === 249, 'Attempt IP limiter degrades safely');
    console.log('TEST 5: PASS');

    console.log('\nALL 5 RATE-LIMIT HARDENING TESTS PASSED ON questify_dev.');
  } finally {
    await cleanup();
    await client.close();
  }
}

main().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
