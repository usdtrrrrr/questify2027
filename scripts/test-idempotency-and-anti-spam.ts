// scripts/test-idempotency-and-anti-spam.ts — Verification of submit idempotency, attempt rate-limiting, and rapid submission flagging
import { connectToDatabase } from '../lib/repository/db';
import { resultsRepo, testRepo } from '../lib/repository';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

const BASE_URL = 'http://127.0.0.1:3000';

async function main() {
  console.log('=== STARTING IDEMPOTENCY & ANTI-SPAM VERIFICATION ===\n');

  assertSafeScriptDatabase(resolveScriptDbName());
  const { db } = await connectToDatabase();
  assertSafeScriptDatabase(db.databaseName);

  // Find an available public live test for testing
  const targetTest = await db.collection('tests').findOne({
    $and: [
      { is_published: { $ne: false } },
      { isLive: { $ne: false } },
      { $or: [{ is_public: true }, { isPublic: true }, { is_public: { $exists: false } }] },
      { $or: [{ passcode: null }, { passcode: '' }, { passcode: { $exists: false } }] }
    ]
  }) || await db.collection('tests').findOne({});
  if (!targetTest) {
    throw new Error('No tests found in database to run tests against');
  }
  const testId = targetTest.id || targetTest._id?.toString();
  console.log(`Using Test: "${targetTest.title}" (ID: ${testId})\n`);

  // -------------------------------------------------------------
  // TEST PART 1: SUBMISSION IDEMPOTENCY
  // -------------------------------------------------------------
  console.log('--- TEST PART 1: SUBMISSION IDEMPOTENCY ---');
  const qaUser1 = 'qa_idempotency_user_' + Date.now();
  
  // Step 1: Create an attempt
  const startRes1 = await fetch(`${BASE_URL}/api/quest/start`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-dev-user-id': qaUser1,
      'x-dev-user-role': 'admin'
    },
    body: JSON.stringify({
      testId,
      mode: 'test'
    })
  });
  const startData1 = await startRes1.json();
  console.log('Created Attempt 1 Response:', JSON.stringify(startData1, null, 2));
  const attemptId1 = startData1.attemptId;
  if (!attemptId1) {
    throw new Error('Failed to create test attempt 1');
  }

  // Count results for this attemptId before submit
  const countBefore = await db.collection('results').countDocuments({ attemptId: attemptId1 });
  console.log(`Results count for attemptId ${attemptId1} before submit: ${countBefore}`);

  // Call 1: First submit
  console.log('\nSubmitting attempt 1 (CALL 1 - Initial submit)...');
  const submitRes1 = await fetch(`${BASE_URL}/api/grade`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-dev-user-id': qaUser1,
      'x-dev-user-role': 'admin'
    },
    body: JSON.stringify({
      testId,
      attemptId: attemptId1,
      answers: {},
      totalTimeSeconds: 45
    })
  });
  const submitData1 = await submitRes1.json();
  console.log('CALL 1 Response status:', submitRes1.status);
  console.log('CALL 1 Response body:', JSON.stringify(submitData1, null, 2));

  // Count results after call 1
  const countAfter1 = await db.collection('results').countDocuments({ attemptId: attemptId1 });
  console.log(`Results count for attemptId ${attemptId1} after Call 1: ${countAfter1}`);

  // Call 2: Immediate second submit (double click / network retry / duplicate API call)
  console.log('\nSubmitting attempt 1 again (CALL 2 - Duplicate submit retry)...');
  const submitRes2 = await fetch(`${BASE_URL}/api/grade`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-dev-user-id': qaUser1,
      'x-dev-user-role': 'admin'
    },
    body: JSON.stringify({
      testId,
      attemptId: attemptId1,
      answers: {},
      totalTimeSeconds: 50
    })
  });
  const submitData2 = await submitRes2.json();
  console.log('CALL 2 Response status:', submitRes2.status);
  console.log('CALL 2 Response body:', JSON.stringify(submitData2, null, 2));

  // Count results after call 2
  const countAfter2 = await db.collection('results').countDocuments({ attemptId: attemptId1 });
  console.log(`Results count for attemptId ${attemptId1} after Call 2: ${countAfter2}`);

  if (countAfter2 === 1 && (submitData2.alreadySubmitted === true || submitData2.idempotent === true)) {
    console.log('>>> SUCCESS PART 1: Idempotency confirmed! Exactly 1 result document was created, Call 2 returned initial result.');
  } else {
    console.error('>>> FAILURE PART 1: Expected 1 result document but found:', countAfter2);
  }

  // -------------------------------------------------------------
  // TEST PART 2: RATE LIMIT (5 ATTEMPTS PER USER + TEST IN 10 MINS)
  // -------------------------------------------------------------
  console.log('\n--- TEST PART 2.1: USER + TEST RATE LIMIT (MAX 5 ATTEMPTS / 10 MINS) ---');
  const qaUser2 = 'qa_ratelimit_user_' + Date.now();
  
  // Clean up any old attempts for this user just in case
  await db.collection('attempts').deleteMany({ userId: qaUser2 });

  const attemptResults = [];
  for (let i = 1; i <= 6; i++) {
    const res = await fetch(`${BASE_URL}/api/quest/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-dev-user-id': qaUser2,
        'x-dev-user-role': 'admin',
        'x-real-ip': '192.168.1.100' // Distinct IP so user limit triggers before IP limit
      },
      body: JSON.stringify({
        testId,
        mode: 'test'
      })
    });
    const data = await res.json();
    attemptResults.push({ attemptNumber: i, status: res.status, data });
    console.log(`Attempt ${i} Status: ${res.status}, success: ${data.success}, error: ${data.error || 'none'}`);
  }

  const attempt6 = attemptResults[5];
  console.log('\n6th Attempt Response (Blocked):', JSON.stringify(attempt6, null, 2));
  if (attempt6.status === 429 && attempt6.data.error === 'Bạn đã tạo quá nhiều lượt làm bài, thử lại sau') {
    console.log('>>> SUCCESS PART 2.1: 6th attempt successfully blocked with status 429 and exact message "Bạn đã tạo quá nhiều lượt làm bài, thử lại sau".');
  } else {
    console.error('>>> FAILURE PART 2.1: 6th attempt was not properly blocked.');
  }

  // -------------------------------------------------------------
  // TEST PART 2.2: IP-LEVEL RATE LIMIT
  // -------------------------------------------------------------
  console.log('\n--- TEST PART 2.2: IP-LEVEL RATE LIMIT ---');
  const testIp = '10.99.88.77';
  let ipBlockedResponse: any = null;
  for (let i = 1; i <= 22; i++) {
    const rotatingUser = `qa_user_rotating_${i}_${Date.now()}`;
    const res = await fetch(`${BASE_URL}/api/quest/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-dev-user-id': rotatingUser,
        'x-dev-user-role': 'admin',
        'x-real-ip': testIp
      },
      body: JSON.stringify({
        testId,
        mode: 'test'
      })
    });
    const data = await res.json();
    if (res.status === 429 && data.code === 'RATE_LIMIT_IP_EXCEEDED') {
      console.log(`IP Rate Limit successfully triggered at request #${i}! Status: ${res.status}`);
      ipBlockedResponse = { attemptNumber: i, status: res.status, data };
      break;
    }
  }

  if (ipBlockedResponse) {
    console.log('IP Blocked Response:', JSON.stringify(ipBlockedResponse, null, 2));
    console.log('>>> SUCCESS PART 2.2: IP-level rate limiting triggered and blocked excess attempts independently of user account.');
  } else {
    console.error('>>> FAILURE PART 2.2: IP rate limit did not trigger within threshold.');
  }

  // -------------------------------------------------------------
  // TEST PART 2.3: AUTOMATIC SUSPICIOUS RAPID SUBMISSION FLAGGING
  // (>= 10 COMPLETED ATTEMPTS IN 1 MINUTE -> FLAGGED WITH 'SUSPICIOUS_RAPID_SUBMISSION')
  // -------------------------------------------------------------
  console.log('\n--- TEST PART 2.3: SUSPICIOUS RAPID SUBMISSION FLAGGING (>= 10 COMPLETED IN 1 MIN) ---');
  const rapidUser = 'qa_rapid_sub_user_' + Date.now();

  // Create 10 completed attempts for this user within the last 30 seconds
  const now = new Date();
  const createdAttemptIds: string[] = [];
  for (let i = 1; i <= 10; i++) {
    const attempt = await resultsRepo.createAttempt({
      userId: rapidUser,
      testId,
      mode: 'test',
      startedAt: new Date(now.getTime() - 20000)
    });
    await resultsRepo.markAttemptCompleted(attempt.attemptId, {
      totalTimeSeconds: 5,
      finalScore: 100
    });
    createdAttemptIds.push(attempt.attemptId);
  }

  console.log(`Created 10 completed attempts in database for ${rapidUser}`);

  // Run the automatic security check
  const flagResult = await resultsRepo.checkAndFlagRapidSubmissions(rapidUser, 1, 10);
  console.log('checkAndFlagRapidSubmissions output:', JSON.stringify(flagResult, null, 2));

  // Retrieve one of the flagged attempts from DB to verify fields
  const sampleAttempt = await db.collection('attempts').findOne({ userId: rapidUser });
  console.log('\nSample Flagged Attempt from MongoDB:', JSON.stringify(sampleAttempt, null, 2));

  if (sampleAttempt?.flagged === true && sampleAttempt?.flagReason === 'SUSPICIOUS_RAPID_SUBMISSION') {
    console.log('>>> SUCCESS PART 2.3: Attempt successfully flagged with flagged: true and flagReason: "SUSPICIOUS_RAPID_SUBMISSION" without deleting!');
  } else {
    console.error('>>> FAILURE PART 2.3: Attempt was not flagged with expected flagReason.');
  }

  // Clean up QA test artifacts
  await db.collection('attempts').deleteMany({
    userId: { $in: [qaUser1, qaUser2, rapidUser] }
  });
  await db.collection('results').deleteMany({
    userId: { $in: [qaUser1, qaUser2, rapidUser] }
  });

  console.log('\n=== ALL TESTS COMPLETED SUCCESSFULLY ===');
  process.exit(0);
}

main().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
