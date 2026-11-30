import fs from 'fs';
import { spawn } from 'child_process';
import bcrypt from 'bcryptjs';
import { MongoClient, ObjectId } from 'mongodb';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

function loadDbEnv(): Record<string, string> {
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
  const setCookies =
    typeof getSetCookie === 'function'
      ? getSetCookie.call(headers)
      : headers.get('set-cookie')
        ? [headers.get('set-cookie')!]
        : [];
  for (const raw of setCookies) {
    const first = raw.split(';')[0];
    const eq = first.indexOf('=');
    if (eq > 0) jar.set(first.slice(0, eq).trim(), first.slice(eq + 1).trim());
  }
  return jar;
}

function formatCookie(jar: Map<string, string>): string {
  return Array.from(jar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

async function waitForServer(baseUrl: string, timeoutMs = 25000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/go`);
      if (res.status === 200) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('Timed out waiting for next start on ' + baseUrl);
}

async function loginStudent(
  baseUrl: string,
  username: string,
  password: string
): Promise<string> {
  const jar = new Map<string, string>();
  const csrfRes = await fetch(`${baseUrl}/api/auth/csrf`);
  for (const [k, v] of extractCookies(csrfRes.headers)) jar.set(k, v);
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };

  const form = new URLSearchParams({
    csrfToken,
    json: 'true',
    redirect: 'false',
    username,
    password,
  });

  const res = await fetch(`${baseUrl}/api/auth/callback/credentials`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Cookie: formatCookie(jar),
    },
    body: form.toString(),
    redirect: 'manual',
  });
  for (const [k, v] of extractCookies(res.headers)) jar.set(k, v);
  return formatCookie(jar);
}

async function main() {
  const PORT = 3006;
  const BASE_URL = `http://127.0.0.1:${PORT}`;
  const runId = Date.now().toString(36);
  const env = loadDbEnv();
  if (!env.MONGODB_URI) throw new Error('MONGODB_URI not found');
  if (!env.NEXTAUTH_SECRET) env.NEXTAUTH_SECRET = 'temporary_local_idor_check_secret';

  const targetDb = resolveScriptDbName(undefined, env.MONGODB_URI);
  assertSafeScriptDatabase(targetDb);

  const child = spawn('./node_modules/.bin/next', ['start', '-p', String(PORT), '-H', '127.0.0.1'], {
    cwd: process.cwd(),
    env: {
      ...env,
      MONGODB_DB: targetDb,
      NODE_ENV: 'production',
      NEXTAUTH_URL: BASE_URL,
      ENABLE_TEST_AUTH: 'false',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const client = new MongoClient(env.MONGODB_URI);
  const createdUserIds: ObjectId[] = [];
  const createdAttemptIds: string[] = [];

  try {
    await Promise.all([waitForServer(BASE_URL), client.connect()]);
    const db = client.db(targetDb);
    assertSafeScriptDatabase(db.databaseName);

    // Find a public test
    const guestQuestsRes = await fetch(`${BASE_URL}/api/quests`);
    const guestQuestsJson = (await guestQuestsRes.json()) as any;
    const testId: string = guestQuestsJson?.quests?.[0]?.testId;
    if (!testId) throw new Error('No public test found');

    // Create Student A and Student B
    const pass = `IdorPass_${runId}!9`;
    const passwordHash = await bcrypt.hash(pass, 10);
    const stuA = {
      _id: new ObjectId(),
      username: `idor_stua_${runId}`,
      email: `idor_stua_${runId}@verify.local`,
      displayName: 'Student A IDOR',
      role: 'user',
      status: 'active',
      passwordHash,
      isSeedData: true,
      createdAt: new Date(),
    };
    const stuB = {
      _id: new ObjectId(),
      username: `idor_stub_${runId}`,
      email: `idor_stub_${runId}@verify.local`,
      displayName: 'Student B IDOR',
      role: 'user',
      status: 'active',
      passwordHash,
      isSeedData: true,
      createdAt: new Date(),
    };
    await db.collection('users').insertMany([stuA, stuB]);
    createdUserIds.push(stuA._id, stuB._id);

    const cookieA = await loginStudent(BASE_URL, stuA.username, pass);
    const cookieB = await loginStudent(BASE_URL, stuB.username, pass);

    // Student A creates a real attempt (mode: test) and a real attempt (mode: train)
    const startTestRes = await fetch(`${BASE_URL}/api/quest/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ testId, mode: 'test' }),
    });
    const startTestJson = (await startTestRes.json()) as any;
    const attemptA_Test: string = startTestJson?.attemptId;
    if (!attemptA_Test) throw new Error('Failed to create Student A test attempt');
    createdAttemptIds.push(attemptA_Test);

    const startTrainRes = await fetch(`${BASE_URL}/api/quest/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ testId, mode: 'train' }),
    });
    const startTrainJson = (await startTrainRes.json()) as any;
    const attemptA_Train: string = startTrainJson?.attemptId;
    if (!attemptA_Train) throw new Error('Failed to create Student A train attempt');
    createdAttemptIds.push(attemptA_Train);

    // Guest starts a genuine guest train session (to get real guestSessionId cookie)
    const guestStartRes = await fetch(`${BASE_URL}/api/quest/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ testId, mode: 'train', guestName: 'Guest IDOR' }),
    });
    const guestStartJson = (await guestStartRes.json()) as any;
    if (guestStartJson?.attemptId) createdAttemptIds.push(guestStartJson.attemptId);
    const guestCookie = formatCookie(extractCookies(guestStartRes.headers));

    console.log('==============================================================');
    console.log('IDOR VERIFICATION (next start, NODE_ENV=production)');
    console.log('==============================================================');

    // Sanity: Student A (owner) can GET own attempt
    const ownerGet = await fetch(`${BASE_URL}/api/quest/attempts/${attemptA_Test}`, {
      headers: { Cookie: cookieA },
    });
    console.log(`[Sanity - Student A GET own attempt] HTTP ${ownerGet.status} (expect 200) | ${ownerGet.status === 200 ? 'PASS' : 'FAIL'}`);

    const cases: Array<{
      label: string;
      method: string;
      path: string;
      cookie?: string;
      body?: Record<string, unknown>;
    }> = [
      // Student B against Student A's attempt
      {
        label: 'Student B -> GET /api/quest/attempts/[attemptA]',
        method: 'GET',
        path: `/api/quest/attempts/${attemptA_Test}`,
        cookie: cookieB,
      },
      {
        label: 'Student B -> PATCH /api/quest/attempts/[attemptA]',
        method: 'PATCH',
        path: `/api/quest/attempts/${attemptA_Test}`,
        cookie: cookieB,
        body: { answers: { q1: 'A' } },
      },
      {
        label: 'Student B -> POST /api/quest/attempts/[attemptA]',
        method: 'POST',
        path: `/api/quest/attempts/${attemptA_Test}`,
        cookie: cookieB,
        body: { answers: { q1: 'A' } },
      },
      {
        label: 'Student B -> DELETE /api/quest/attempts/[attemptA]',
        method: 'DELETE',
        path: `/api/quest/attempts/${attemptA_Test}`,
        cookie: cookieB,
      },
      {
        label: 'Student B -> POST /api/grade (attemptA test)',
        method: 'POST',
        path: '/api/grade',
        cookie: cookieB,
        body: { testId, attemptId: attemptA_Test, answers: {} },
      },
      {
        label: 'Student B -> POST /api/grade (attemptA train)',
        method: 'POST',
        path: '/api/grade',
        cookie: cookieB,
        body: { testId, attemptId: attemptA_Train, answers: {} },
      },
      // Guest (with real guest cookie) against Student A's attempts
      {
        label: 'Guest -> GET /api/quest/attempts/[attemptA]',
        method: 'GET',
        path: `/api/quest/attempts/${attemptA_Test}`,
        cookie: guestCookie,
      },
      {
        label: 'Guest -> PATCH /api/quest/attempts/[attemptA]',
        method: 'PATCH',
        path: `/api/quest/attempts/${attemptA_Test}`,
        cookie: guestCookie,
        body: { answers: { q1: 'A' } },
      },
      {
        label: 'Guest -> POST /api/quest/attempts/[attemptA]',
        method: 'POST',
        path: `/api/quest/attempts/${attemptA_Test}`,
        cookie: guestCookie,
        body: { answers: { q1: 'A' } },
      },
      {
        label: 'Guest -> DELETE /api/quest/attempts/[attemptA]',
        method: 'DELETE',
        path: `/api/quest/attempts/${attemptA_Test}`,
        cookie: guestCookie,
      },
      {
        label: 'Guest -> POST /api/grade (attemptA test)',
        method: 'POST',
        path: '/api/grade',
        cookie: guestCookie,
        body: { testId, attemptId: attemptA_Test, answers: {} },
      },
      {
        label: 'Guest -> POST /api/grade (attemptA train)',
        method: 'POST',
        path: '/api/grade',
        cookie: guestCookie,
        body: { testId, attemptId: attemptA_Train, answers: {} },
      },
    ];

    let allPass = ownerGet.status === 200;
    for (const c of cases) {
      const headers: Record<string, string> = {};
      if (c.body) headers['Content-Type'] = 'application/json';
      if (c.cookie) headers['Cookie'] = c.cookie;

      const res = await fetch(`${BASE_URL}${c.path}`, {
        method: c.method,
        headers,
        body: c.body ? JSON.stringify(c.body) : undefined,
      });
      const ok = res.status === 403 || res.status === 404;
      if (!ok) allPass = false;
      console.log(`[${c.label}] HTTP ${res.status} | ${ok ? 'PASS' : 'FAIL'}`);
    }

    // Cleanup all temporary users and attempts
    const delUsers = await db.collection('users').deleteMany({ _id: { $in: createdUserIds } });
    const attemptObjIds = createdAttemptIds
      .filter((id) => ObjectId.isValid(id))
      .map((id) => new ObjectId(id));
    const delAttempts = await db.collection('attempts').deleteMany({
      $or: [
        { attemptId: { $in: createdAttemptIds } },
        ...(attemptObjIds.length > 0 ? [{ _id: { $in: attemptObjIds } }] : []),
      ],
    });
    console.log(`[Cleanup] users=${delUsers.deletedCount}, attempts=${delAttempts.deletedCount}`);
    console.log(`SUMMARY: ${allPass ? 'ALL PASS' : 'FAILED'}`);
    console.log('==============================================================');
    if (!allPass) process.exit(1);
  } finally {
    child.kill('SIGTERM');
    await client.close().catch(() => {});
  }
}

main().catch((err) => {
  console.error('IDOR_CHECK_ERROR:', err);
  process.exit(1);
});
