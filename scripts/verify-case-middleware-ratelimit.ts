import fs from 'fs';
import { spawn } from 'child_process';
import bcrypt from 'bcryptjs';
import { MongoClient, ObjectId } from 'mongodb';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

function loadEnvFromRunningNextServer(): Record<string, string> {
  const env: Record<string, string> = {};
  const allowedKeys = new Set(['MONGODB_URI', 'DATABASE_URL', 'NEXTAUTH_SECRET']);
  for (const [k, v] of Object.entries(process.env)) {
    if (typeof v === 'string') env[k] = v;
  }
  try {
    const pids = fs.readdirSync('/proc').filter((d) => /^\d+$/.test(d));
    for (const pid of pids) {
      try {
        const cmd = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8');
        if (cmd.includes('next-server') || cmd.includes('next dev')) {
          const raw = fs.readFileSync(`/proc/${pid}/environ`, 'utf8');
          for (const entry of raw.split('\0')) {
            const idx = entry.indexOf('=');
            if (idx > 0) {
              const key = entry.slice(0, idx);
              const val = entry.slice(idx + 1);
              if (allowedKeys.has(key) && !env[key]) env[key] = val;
            }
          }
          if (env.MONGODB_URI) break;
        }
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore
  }
  delete env.PORT;
  return env;
}

function extractCookies(headers: Headers): Map<string, string> {
  const jar = new Map<string, string>();
  const getSetCookie = (headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
  const setCookies = typeof getSetCookie === 'function'
    ? getSetCookie.call(headers)
    : (headers.get('set-cookie') ? [headers.get('set-cookie')!] : []);

  for (const raw of setCookies) {
    const firstPart = raw.split(';')[0];
    const eqIdx = firstPart.indexOf('=');
    if (eqIdx > 0) {
      jar.set(firstPart.slice(0, eqIdx).trim(), firstPart.slice(eqIdx + 1).trim());
    }
  }
  return jar;
}

function formatCookieHeader(jar: Map<string, string>): string {
  return Array.from(jar.entries()).map(([k, v]) => `${k}=${v}`).join('; ');
}

async function waitForServer(baseUrl: string, probePath = '/go', timeoutMs = 30000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}${probePath}`, { redirect: 'manual' });
      if (res.status > 0) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('Timed out waiting for server at ' + baseUrl);
}

async function loginWithCredentials(
  baseUrl: string,
  fields: Record<string, string>
): Promise<{ status: number; sessionUser: { id?: string; username?: string; role?: string } | null; cookieHeader: string }> {
  const jar = new Map<string, string>();
  const csrfRes = await fetch(`${baseUrl}/api/auth/csrf`);
  for (const [k, v] of extractCookies(csrfRes.headers)) jar.set(k, v);
  const csrfData = (await csrfRes.json()) as { csrfToken?: string };

  const form = new URLSearchParams({
    csrfToken: csrfData?.csrfToken || '',
    json: 'true',
    redirect: 'false',
    ...fields,
  });

  const loginRes = await fetch(`${baseUrl}/api/auth/callback/credentials`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Cookie: formatCookieHeader(jar),
    },
    body: form.toString(),
    redirect: 'manual',
  });
  for (const [k, v] of extractCookies(loginRes.headers)) jar.set(k, v);
  const cookieHeader = formatCookieHeader(jar);

  const sessRes = await fetch(`${baseUrl}/api/auth/session`, {
    headers: { Cookie: cookieHeader },
  });
  const sessData = (await sessRes.json().catch(() => ({}))) as { user?: { id?: string; username?: string; role?: string } };
  return {
    status: loginRes.status,
    sessionUser: sessData?.user || null,
    cookieHeader,
  };
}

async function main() {
  const env = loadEnvFromRunningNextServer();
  if (!env.MONGODB_URI) throw new Error('MONGODB_URI not found');
  if (!env.NEXTAUTH_SECRET) {
    env.NEXTAUTH_SECRET = 'temporary_local_verification_secret_only';
  }

  const targetDb = resolveScriptDbName(undefined, env.MONGODB_URI);
  assertSafeScriptDatabase(targetDb);

  const runId = Date.now().toString(36);
  const PORT_MAIN = 3005;
  const BASE_MAIN = `http://127.0.0.1:${PORT_MAIN}`;
  const PORT_NO_SECRET = 3006;
  const BASE_NO_SECRET = `http://127.0.0.1:${PORT_NO_SECRET}`;

  const childMain = spawn('./node_modules/.bin/next', ['start', '-p', String(PORT_MAIN), '-H', '127.0.0.1'], {
    cwd: process.cwd(),
    env: {
      ...env,
      MONGODB_DB: targetDb,
      NODE_ENV: 'production',
      NEXTAUTH_URL: BASE_MAIN,
      ENABLE_TEST_AUTH: 'false',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const noSecretEnv = { ...env };
  delete noSecretEnv.NEXTAUTH_SECRET;
  const childNoSecret = spawn('./node_modules/.bin/next', ['start', '-p', String(PORT_NO_SECRET), '-H', '127.0.0.1'], {
    cwd: process.cwd(),
    env: {
      ...noSecretEnv,
      MONGODB_DB: targetDb,
      NODE_ENV: 'production',
      NEXTAUTH_URL: BASE_NO_SECRET,
      ENABLE_TEST_AUTH: 'false',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const client = new MongoClient(env.MONGODB_URI);
  const createdUserIds: ObjectId[] = [];
  const createdTestIds: string[] = [];
  const createdAttemptIds: string[] = [];

  try {
    await Promise.all([
      waitForServer(BASE_MAIN),
      waitForServer(BASE_NO_SECRET),
      client.connect(),
    ]);

    const db = client.db(targetDb);
    assertSafeScriptDatabase(db.databaseName);

    // 1) Uppercase username login check
    const lowerUserA = `verify_stud_a_${runId}`;
    const lowerUserB = `verify_stud_b_${runId}`;
    const pw = `Verify#${runId}Aa1`;
    const pwHash = await bcrypt.hash(pw, 10);
    const now = new Date();

    const insA = await db.collection('users').insertOne({
      username: lowerUserA,
      email: `${lowerUserA}@verify.local`,
      passwordHash: pwHash,
      role: 'user',
      status: 'active',
      displayName: 'Verify Student A',
      isSeedData: true,
      createdAt: now,
      updatedAt: now,
    });
    createdUserIds.push(insA.insertedId);

    const insB = await db.collection('users').insertOne({
      username: lowerUserB,
      email: `${lowerUserB}@verify.local`,
      passwordHash: pwHash,
      role: 'user',
      status: 'active',
      displayName: 'Verify Student B',
      isSeedData: true,
      createdAt: now,
      updatedAt: now,
    });
    createdUserIds.push(insB.insertedId);

    const upperLoginA = await loginWithCredentials(BASE_MAIN, {
      username: lowerUserA.toUpperCase(),
      password: pw,
    });
    const loginB = await loginWithCredentials(BASE_MAIN, {
      username: lowerUserB,
      password: pw,
    });

    console.log('=== 1) UPPERCASE USERNAME LOGIN ===');
    console.log(
      JSON.stringify({
        inputUsername: lowerUserA.toUpperCase(),
        httpStatus: upperLoginA.status,
        sessionAuthenticated: Boolean(upperLoginA.sessionUser?.id),
        resolvedUsername: upperLoginA.sessionUser?.username || null,
        role: upperLoginA.sessionUser?.role || null,
      })
    );

    // 2) Middleware checks
    const signinRes = await fetch(`${BASE_MAIN}/signin`, { redirect: 'manual' });
    const noSecretAdminRes = await fetch(`${BASE_NO_SECRET}/admin`, { redirect: 'manual' });
    const noSecretEducatorRes = await fetch(`${BASE_NO_SECRET}/educator`, { redirect: 'manual' });

    console.log('=== 2) MIDDLEWARE & /signin CHECK ===');
    console.log(
      JSON.stringify({
        signinStatus: signinRes.status,
        prodNoSecretAdminStatus: noSecretAdminRes.status,
        prodNoSecretEducatorStatus: noSecretEducatorRes.status,
      })
    );

    // 3) Passcode rate-limit check: 2 students sharing IP vs 2 guests sharing IP
    const tmpTestId = `verify_passcode_${runId}`;
    createdTestIds.push(tmpTestId);
    await db.collection('tests').insertOne({
      id: tmpTestId,
      levelId: tmpTestId,
      title: 'Verify Passcode Rate Limit',
      isPublished: true,
      is_published: true,
      isLive: true,
      visibility: 'private',
      accessControl: 'passcode',
      accessCode: 'PASS999',
      allowedModes: ['train', 'test'],
      questions: [
        {
          id: 'q1',
          type: 'multiple-choice',
          question: '2+2=?',
          options: ['3', '4'],
          correctAnswer: '4',
          points: 10,
        },
      ],
      isSeedData: true,
      createdAt: now,
      updatedAt: now,
    });

    const sharedStudentIp = '203.0.113.50';
    const studentAResults: Array<{ attempt: number; status: number; code: string | null; remaining: number | null }> = [];
    for (let i = 1; i <= 6; i++) {
      const res = await fetch(`${BASE_MAIN}/api/quest/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': sharedStudentIp,
          Cookie: upperLoginA.cookieHeader,
        },
        body: JSON.stringify({ testId: tmpTestId, mode: 'train', code: `WRONG${i}` }),
      });
      const json = (await res.json().catch(() => ({}))) as any;
      studentAResults.push({
        attempt: i,
        status: res.status,
        code: json.code || null,
        remaining: json.remainingAttempts ?? null,
      });
    }

    const studentBWrongRes = await fetch(`${BASE_MAIN}/api/quest/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': sharedStudentIp,
        Cookie: loginB.cookieHeader,
      },
      body: JSON.stringify({ testId: tmpTestId, mode: 'train', code: 'WRONG_B' }),
    });
    const studentBWrongJson = (await studentBWrongRes.json().catch(() => ({}))) as any;

    const studentBRightRes = await fetch(`${BASE_MAIN}/api/quest/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': sharedStudentIp,
        Cookie: loginB.cookieHeader,
      },
      body: JSON.stringify({ testId: tmpTestId, mode: 'train', code: 'PASS999' }),
    });
    const studentBRightJson = (await studentBRightRes.json().catch(() => ({}))) as any;
    if (studentBRightJson?.attemptId) createdAttemptIds.push(studentBRightJson.attemptId);

    const sharedGuestIp = '203.0.113.51';
    for (let i = 1; i <= 5; i++) {
      await fetch(`${BASE_MAIN}/api/quest/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': sharedGuestIp,
        },
        body: JSON.stringify({ testId: tmpTestId, mode: 'train', guestName: 'Guest 1', code: `GW${i}` }),
      });
    }
    const guest2SameIpRes = await fetch(`${BASE_MAIN}/api/quest/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': sharedGuestIp,
      },
      body: JSON.stringify({ testId: tmpTestId, mode: 'train', guestName: 'Guest 2', code: 'PASS999' }),
    });
    const guest2SameIpJson = (await guest2SameIpRes.json().catch(() => ({}))) as any;

    console.log('=== 3) PASSCODE RATE LIMIT (2 STUDENTS SAME IP + GUEST IP) ===');
    console.log(
      JSON.stringify(
        {
          sharedStudentIp,
          studentA_wrong_6_times: studentAResults,
          studentB_same_ip_after_A_locked_wrong_code: {
            status: studentBWrongRes.status,
            code: studentBWrongJson.code || null,
            remainingAttempts: studentBWrongJson.remainingAttempts ?? null,
          },
          studentB_same_ip_after_A_locked_valid_code: {
            status: studentBRightRes.status,
            success: Boolean(studentBRightJson.success),
            lockedByStudentA: studentBRightRes.status === 429,
          },
          sharedGuestIp,
          guest2_same_ip_after_guest1_locked_valid_code: {
            status: guest2SameIpRes.status,
            code: guest2SameIpJson.code || null,
          },
        },
        null,
        2
      )
    );
  } finally {
    try {
      const db = client.db();
      if (createdAttemptIds.length > 0) {
        await db.collection('attempts').deleteMany({ id: { $in: createdAttemptIds } });
      }
      if (createdTestIds.length > 0) {
        await db.collection('tests').deleteMany({ id: { $in: createdTestIds } });
      }
      if (createdUserIds.length > 0) {
        await db.collection('users').deleteMany({ _id: { $in: createdUserIds } });
      }
      await db.collection('attempts').deleteMany({ isSeedData: true });
      await db.collection('tests').deleteMany({ isSeedData: true });
      await db.collection('users').deleteMany({ isSeedData: true });
    } catch {
      // ignore cleanup error
    }
    await client.close();
    childMain.kill('SIGTERM');
    childNoSecret.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error('Verification error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
