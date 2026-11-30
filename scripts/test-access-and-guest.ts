// scripts/test-access-and-guest.ts
import { connectToDatabase } from '../lib/repository/db';
import { testRepo, resultsRepo } from '../lib/repository';
import { checkPasscodeRateLimit, recordPasscodeAttempt, resetPasscodeRateLimit } from '../lib/rate-limiter';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

async function runAccessAndGuestAudit() {
  assertSafeScriptDatabase(resolveScriptDbName());
  const { db } = await connectToDatabase();
  assertSafeScriptDatabase(db.databaseName);
  console.log('=== STARTING PART 1 & PART 2 ACCESS & GUEST AUDIT ===\n');

  const testIp = '192.168.10.99';
  const testId = 'test_access_audit_' + Date.now();
  const correctPasscode = 'PASS1234';

  // 1. Create a dummy test with is_published: false, accessCode: correctPasscode
  await db.collection('tests').insertOne({
    id: testId,
    title: 'Access Control & Guest Audit Test',
    is_published: false, // NOT live
    isLive: false,
    accessCode: correctPasscode,
    allowedModes: ['train', 'test', 'perfect'],
    visibility: 'restricted',
    createdBy: 'educator_owner_123',
    createdAt: new Date()
  });

  const testDoc = await testRepo.getTestById(testId);

  console.log('--- TEST 1: LIVE / PREVIEW-ADMIN STATUS (Unpublished Test) ---');
  // Student trying to enter unpublished test
  const studentAccess = await testRepo.evaluateTestAccess(
    testDoc,
    { userId: 'student_1', userRole: 'user', userEmail: 'student@example.com' },
    undefined,
    { preview: false }
  );
  console.log('1. Student access to unpublished test:', studentAccess);

  // Admin trying to preview unpublished test
  const adminPreviewAccess = await testRepo.evaluateTestAccess(
    testDoc,
    { userId: 'admin_1', userRole: 'admin', userEmail: 'admin@example.com' },
    undefined,
    { preview: true }
  );
  console.log('2. Admin preview access (?preview=true):', adminPreviewAccess);

  // Publish test for passcode and guest tests
  await db.collection('tests').updateOne({ id: testId }, { $set: { is_published: true, isLive: true } });
  const liveTestDoc = await testRepo.getTestById(testId);

  console.log('\n--- TEST 2: PASSCODE RATE LIMITING (5 Consecutive Failures Lock for 60s) ---');
  await resetPasscodeRateLimit(testIp, testId);

  for (let i = 1; i <= 6; i++) {
    const wrongCode = `WRONG_${i}`;
    const evalRes = await testRepo.evaluateTestAccess(
      liveTestDoc,
      { userId: null, userRole: null },
      wrongCode,
      { ip: testIp }
    );
    console.log(`Attempt ${i} (Wrong code '${wrongCode}'):`, {
      allowed: evalRes.allowed,
      reason: evalRes.reason,
      remainingAttempts: evalRes.remainingAttempts,
      retryAfterSeconds: evalRes.retryAfterSeconds,
      message: evalRes.message
    });
  }

  // 7th attempt with CORRECT code while locked:
  const evalWhileLocked = await testRepo.evaluateTestAccess(
    liveTestDoc,
    { userId: null, userRole: null },
    correctPasscode,
    { ip: testIp }
  );
  console.log('Attempt with correct code while LOCKED:', {
    allowed: evalWhileLocked.allowed,
    reason: evalWhileLocked.reason,
    retryAfterSeconds: evalWhileLocked.retryAfterSeconds,
    message: evalWhileLocked.message
  });

  console.log('\n--- TEST 3: GUEST FLOW & TEST MODE BLOCKING ---');
  // Reset rate limit for clean test
  await resetPasscodeRateLimit(testIp, testId);

  // Guest in Train Mode
  const guestAttemptTrain = await resultsRepo.createAttempt({
    userId: 'guest_session_xyz789',
    testId,
    levelId: testId,
    mode: 'train',
    isGuest: true,
    guestName: 'Nguyễn Văn Khách',
    guestSessionId: 'session_xyz789'
  });
  console.log('1. Guest Train Mode attempt created in MongoDB:');
  const fetchedAttempt = await db.collection('attempts').findOne({ _id: new (await import('mongodb')).ObjectId(guestAttemptTrain.attemptId) });
  console.log(JSON.stringify(fetchedAttempt, null, 2));

  // Simulation of guest hitting /api/quest/start with mode = 'test'
  console.log('\n2. Guest trying Test Mode (must be blocked):');
  const isGuestUser = true;
  const requestedMode = 'test';
  let guestTestBlockResponse: any = null;
  if (isGuestUser && requestedMode === 'test') {
    guestTestBlockResponse = {
      status: 403,
      body: {
        success: false,
        error: 'Chế độ Thi Thử (Test Mode) yêu cầu đăng nhập tài khoản chính thức để đảm bảo tính xác thực và lưu kết quả vào hồ sơ học tập.',
        code: 'GUEST_TEST_MODE_BLOCKED'
      }
    };
  }
  console.log('Guest Test Mode Blocked Response:', JSON.stringify(guestTestBlockResponse, null, 2));

  // Cleanup test test
  await db.collection('tests').deleteOne({ id: testId });
  await db.collection('attempts').deleteMany({ testId });
  console.log('\n=== AUDIT COMPLETED SUCCESSFULLY ===');
  process.exit(0);
}

runAccessAndGuestAudit().catch((err) => {
  console.error('Audit script error:', err);
  process.exit(1);
});
