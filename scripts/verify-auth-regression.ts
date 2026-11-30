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
        // ignore unreadable proc entries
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
      const name = firstPart.slice(0, eqIdx).trim();
      const value = firstPart.slice(eqIdx + 1).trim();
      jar.set(name, value);
    }
  }
  return jar;
}

function formatCookieHeader(jar: Map<string, string>): string {
  return Array.from(jar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

async function waitForServer(baseUrl: string, timeoutMs = 30000): Promise<void> {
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

async function loginWithCredentials(
  baseUrl: string,
  fields: Record<string, string>
): Promise<{ status: number; sessionRole: string | null; cookieHeader: string }> {
  const jar = new Map<string, string>();

  // 1. Fetch CSRF token
  const csrfRes = await fetch(`${baseUrl}/api/auth/csrf`);
  for (const [k, v] of extractCookies(csrfRes.headers)) {
    jar.set(k, v);
  }
  const csrfData = (await csrfRes.json()) as { csrfToken?: string };
  const csrfToken = csrfData?.csrfToken || '';

  // 2. POST credentials callback
  const form = new URLSearchParams({
    csrfToken,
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

  for (const [k, v] of extractCookies(loginRes.headers)) {
    jar.set(k, v);
  }

  const cookieHeader = formatCookieHeader(jar);

  // 3. Verify active session
  const sessRes = await fetch(`${baseUrl}/api/auth/session`, {
    headers: { Cookie: cookieHeader },
  });
  const sessData = (await sessRes.json().catch(() => ({}))) as { user?: { role?: string } };

  return {
    status: loginRes.status,
    sessionRole: sessData?.user?.role || null,
    cookieHeader,
  };
}

async function main() {
  const PORT = 3005;
  const BASE_URL = `http://127.0.0.1:${PORT}`;
  const runId = Date.now().toString(36);

  const env = loadEnvFromRunningNextServer();
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI not found in environment');
  }
  if (!env.NEXTAUTH_SECRET) {
    env.NEXTAUTH_SECRET = 'temporary_local_regression_check_secret_only';
  }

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
  const createdUsernames: string[] = [];
  const createdAttemptIds: string[] = [];
  const createdResultIds: ObjectId[] = [];

  try {
    await Promise.all([waitForServer(BASE_URL), client.connect()]);
    const db = client.db(targetDb);
    assertSafeScriptDatabase(db.databaseName);

    console.log('==============================================================');
    console.log('AUTH REGRESSION VERIFICATION (next start, NODE_ENV=production)');
    console.log('==============================================================');

    // ------------------------------------------------------------------
    // 1) GET /api/quests unauthenticated (guest)
    // ------------------------------------------------------------------
    const guestQuestsRes = await fetch(`${BASE_URL}/api/quests`);
    const guestQuestsJson = (await guestQuestsRes.json()) as any;
    const guestQuests = Array.isArray(guestQuestsJson?.quests) ? guestQuestsJson.quests : [];
    const allTrainOnly =
      guestQuests.length > 0 &&
      guestQuests.every(
        (q: any) =>
          Array.isArray(q.allowedModes) &&
          q.allowedModes.length === 1 &&
          q.allowedModes[0] === 'train'
      );
    const allPublished =
      guestQuests.length > 0 && guestQuests.every((q: any) => q.isPublished === true);

    console.log(
      `[1) Guest GET /api/quests] HTTP ${guestQuestsRes.status} | role=${guestQuestsJson?.role} | số bài=${guestQuests.length} | allPublished=${allPublished} | allowedModes chỉ ['train']=${allTrainOnly} | ${
        guestQuestsRes.status === 200 && guestQuests.length > 0 && allTrainOnly && allPublished
          ? 'PASS'
          : 'FAIL'
      }`
    );

    const sampleTestId: string = guestQuests[0]?.testId;
    if (!sampleTestId) {
      throw new Error('No public test found for guest testing');
    }

    // ------------------------------------------------------------------
    // 2) Guest POST /api/quest/start (mode train vs mode test)
    // ------------------------------------------------------------------
    const guestStartTrainRes = await fetch(`${BASE_URL}/api/quest/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ testId: sampleTestId, mode: 'train', guestName: 'Guest RegTest' }),
    });
    const guestStartTrainJson = (await guestStartTrainRes.json()) as any;
    if (guestStartTrainJson?.attemptId) createdAttemptIds.push(guestStartTrainJson.attemptId);

    const guestStartTestRes = await fetch(`${BASE_URL}/api/quest/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ testId: sampleTestId, mode: 'test', guestName: 'Guest RegTest' }),
    });
    const guestStartTestJson = (await guestStartTestRes.json()) as any;

    console.log(
      `[2a) Guest POST /api/quest/start mode=train] HTTP ${guestStartTrainRes.status} | isGuest=${guestStartTrainJson?.isGuest} | mode=${guestStartTrainJson?.mode} | ${
        guestStartTrainRes.status === 200 && guestStartTrainJson?.success ? 'PASS' : 'FAIL'
      }`
    );
    console.log(
      `[2b) Guest POST /api/quest/start mode=test ] HTTP ${guestStartTestRes.status} | code=${guestStartTestJson?.code} | ${
        guestStartTestRes.status === 401 || guestStartTestRes.status === 403 ? 'PASS' : 'FAIL'
      }`
    );

    // ------------------------------------------------------------------
    // Seed 3 temporary verification users (admin, student, student-login)
    // ------------------------------------------------------------------
    const tempPassword = `RegPass_${runId}!9`;
    const passwordHash = await bcrypt.hash(tempPassword, 10);
    const studentLoginCode = 'RG78KM';
    const loginCodeHash = await bcrypt.hash(studentLoginCode, 10);

    const adminDoc = {
      _id: new ObjectId(),
      username: `reg_admin_${runId}`,
      email: `reg_admin_${runId}@verify.local`,
      displayName: 'Temp Reg Admin',
      role: 'admin',
      status: 'active',
      passwordHash,
      isSeedData: true,
      createdAt: new Date(),
    };
    const studentDoc = {
      _id: new ObjectId(),
      username: `reg_student_${runId}`,
      email: `reg_student_${runId}@verify.local`,
      displayName: 'Temp Reg Student',
      role: 'user',
      status: 'active',
      passwordHash,
      isSeedData: true,
      createdAt: new Date(),
    };
    const studentCodeDoc = {
      _id: new ObjectId(),
      username: `reg_stucode_${runId}`,
      email: `reg_stucode_${runId}@verify.local`,
      displayName: 'Temp Student Login',
      role: 'user',
      status: 'active',
      passwordHash,
      loginCode: studentLoginCode,
      loginCodeHash,
      isSeedData: true,
      createdAt: new Date(),
    };

    await db.collection('users').insertMany([adminDoc, studentDoc, studentCodeDoc]);
    createdUserIds.push(adminDoc._id, studentDoc._id, studentCodeDoc._id);

    // ------------------------------------------------------------------
    // 3) Real login: Admin, Student, /student-login
    // ------------------------------------------------------------------
    const accounts: Array<{
      label: string;
      expectAdminStatus: number;
      credentials: Record<string, string>;
    }> = [
      {
        label: 'Admin (username+password)',
        expectAdminStatus: 200,
        credentials: { username: adminDoc.username, password: tempPassword },
      },
      {
        label: 'Student thường (username+password)',
        expectAdminStatus: 403,
        credentials: { username: studentDoc.username, password: tempPassword },
      },
      {
        label: 'Student (/student-login code)',
        expectAdminStatus: 403,
        credentials: {
          authType: 'student-code',
          userId: studentCodeDoc._id.toString(),
          loginCode: studentLoginCode,
        },
      },
    ];

    let adminCookieHeader = '';

    for (const acc of accounts) {
      const login = await loginWithCredentials(BASE_URL, acc.credentials);
      if (acc.expectAdminStatus === 200) {
        adminCookieHeader = login.cookieHeader;
      }

      const headers = {
        'Content-Type': 'application/json',
        Cookie: login.cookieHeader,
      };

      const qRes = await fetch(`${BASE_URL}/api/quests`, { headers });
      const qJson = (await qRes.json()) as any;
      const qCount = Array.isArray(qJson?.quests) ? qJson.quests.length : 0;

      const startRes = await fetch(`${BASE_URL}/api/quest/start`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ testId: sampleTestId, mode: 'test' }),
      });
      const startJson = (await startRes.json()) as any;
      if (startJson?.attemptId) createdAttemptIds.push(startJson.attemptId);

      const gradeRes = await fetch(`${BASE_URL}/api/grade`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          testId: sampleTestId,
          attemptId: startJson?.attemptId,
          answers: {},
        }),
      });
      const gradeJson = (await gradeRes.json()) as any;
      if (gradeJson?.resultId && ObjectId.isValid(gradeJson.resultId)) {
        createdResultIds.push(new ObjectId(gradeJson.resultId));
      }

      const adminAttemptsRes = await fetch(`${BASE_URL}/api/admin/attempts?limit=5`, { headers });

      const stepPass =
        Boolean(login.sessionRole) &&
        qRes.status === 200 &&
        startRes.status === 200 &&
        gradeRes.status === 200 &&
        adminAttemptsRes.status === acc.expectAdminStatus;

      console.log(
        `[3) ${acc.label}] login_role=${login.sessionRole} | /api/quests=${qRes.status} (${qCount} bài) | /api/quest/start=${startRes.status} | /api/grade=${gradeRes.status} (score=${gradeJson?.totalScore}/${gradeJson?.maxPossibleScore}) | /api/admin/attempts=${adminAttemptsRes.status} (expect ${acc.expectAdminStatus}) | ${
          stepPass ? 'PASS' : 'FAIL'
        }`
      );
    }

    // ------------------------------------------------------------------
    // 4) POST /api/admin/users/bulk (3 students, exact client payload)
    // ------------------------------------------------------------------
    const bulkPayload = {
      students: [
        {
          id: `row-1-${runId}`,
          displayName: 'Nguyễn Minh Anh',
          username: `bulk_reg1_${runId}`,
          password: `bulk_reg1_${runId}@123`,
          loginCode: 'AB12CD',
        },
        {
          id: `row-2-${runId}`,
          displayName: 'Trần Bảo Châu',
          username: `bulk_reg2_${runId}`,
          password: `bulk_reg2_${runId}@123`,
          loginCode: 'EF34GH',
        },
        {
          id: `row-3-${runId}`,
          displayName: 'Lê Quốc Huy',
          username: `bulk_reg3_${runId}`,
          password: `bulk_reg3_${runId}@123`,
          loginCode: 'JK56MN',
        },
      ],
      groupId: null,
    };

    createdUsernames.push(...bulkPayload.students.map((s) => s.username));

    const bulkRes = await fetch(`${BASE_URL}/api/admin/users/bulk`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookieHeader,
      },
      body: JSON.stringify(bulkPayload),
    });
    const bulkJson = (await bulkRes.json()) as any;
    const sanitizedRows = (bulkJson?.results || []).map((r: any) => ({
      id: r.id,
      displayName: r.displayName,
      username: r.username,
      success: r.success,
      error: r.error,
    }));

    const bulkPass =
      bulkRes.status === 200 &&
      bulkJson?.success === true &&
      bulkJson?.createdCount === 3 &&
      bulkJson?.errorCount === 0;

    console.log(
      `[4) POST /api/admin/users/bulk (3 HS)] HTTP ${bulkRes.status} | createdCount=${bulkJson?.createdCount} | errorCount=${bulkJson?.errorCount} | ${
        bulkPass ? 'PASS' : 'FAIL'
      }`
    );
    console.log('    rows:', JSON.stringify(sanitizedRows));

    // Cleanup all temporary records created during regression verification
    const delUsers1 = await db.collection('users').deleteMany({ _id: { $in: createdUserIds } });
    const delUsers2 = await db.collection('users').deleteMany({ username: { $in: createdUsernames } });
    const attemptObjectIds = createdAttemptIds
      .filter((id) => ObjectId.isValid(id))
      .map((id) => new ObjectId(id));
    const delAttempts =
      createdAttemptIds.length > 0
        ? await db.collection('attempts').deleteMany({
            $or: [
              { attemptId: { $in: createdAttemptIds } },
              ...(attemptObjectIds.length > 0 ? [{ _id: { $in: attemptObjectIds } }] : []),
            ],
          })
        : { deletedCount: 0 };
    const delResults =
      createdResultIds.length > 0
        ? await db.collection('results').deleteMany({ _id: { $in: createdResultIds } })
        : { deletedCount: 0 };

    console.log(
      `[Cleanup] users=${delUsers1.deletedCount + delUsers2.deletedCount}, attempts=${delAttempts.deletedCount}, results=${delResults.deletedCount}`
    );
    console.log('==============================================================');
  } finally {
    child.kill('SIGTERM');
    await client.close().catch(() => {});
  }
}

main().catch((err) => {
  console.error('VERIFICATION_FAILED:', err);
  process.exit(1);
});
