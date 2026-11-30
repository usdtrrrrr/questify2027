// scripts/verify-access-hierarchy-and-guest.ts — Automated end-to-end verification of Access Hierarchy, Rate Limit, Guest Mode & Admin/Creator Preview Mode
import { testRepo, resultsRepo } from '../lib/repository';
import { checkPasscodeRateLimit, recordPasscodeAttempt, resetPasscodeRateLimit } from '../lib/rate-limiter';
import { getQuestData } from '../app/quest/[testId]/actions';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

async function runVerification() {
  assertSafeScriptDatabase(resolveScriptDbName());
  console.log('===============================================================');
  console.log('STARTING VERIFICATION: ACCESS HIERARCHY, RATE LIMIT, GUEST & PREVIEW MODE');
  console.log('===============================================================\n');

  let passedAll = true;

  // -------------------------------------------------------------
  // TEST 1: PASSCODE RATE LIMITING BRUTE-FORCE LOCKOUT
  // -------------------------------------------------------------
  console.log('--- TEST 1: PASSCODE RATE LIMITING (5 ATTEMPTS -> 60s LOCK) ---');
  const testIp = '192.168.1.99';
  const testId = 'TEST_RATE_LIMIT_DEMO';
  await resetPasscodeRateLimit(testIp, testId);

  for (let i = 1; i <= 4; i++) {
    const res = await recordPasscodeAttempt(testIp, testId, false);
    console.log(`[Attempt ${i}] Wrong passcode -> Allowed: ${res.allowed}, Locked: ${res.locked}, Remaining: ${res.remainingAttempts}`);
    if (res.locked || res.remainingAttempts !== 5 - i) {
      console.error(`❌ Attempt ${i} expected remaining ${5 - i}, got ${res.remainingAttempts}`);
      passedAll = false;
    }
  }

  // 5th attempt should trigger lock
  const fifthRes = await recordPasscodeAttempt(testIp, testId, false);
  console.log(`[Attempt 5] Wrong passcode -> Allowed: ${fifthRes.allowed}, Locked: ${fifthRes.locked}, RetryAfter: ${fifthRes.retryAfterSeconds}s`);
  if (!fifthRes.locked || fifthRes.allowed || fifthRes.retryAfterSeconds < 55) {
    console.error('❌ 5th attempt failed to lock user!');
    passedAll = false;
  } else {
    console.log('✔ Passcode Rate-Limiter successfully locked client for 60 seconds after 5 failures.');
  }

  // Check state while locked
  const lockCheck = await checkPasscodeRateLimit(testIp, testId);
  console.log(`[Lock Check] Client allowed: ${lockCheck.allowed}, RetryAfter: ${lockCheck.retryAfterSeconds}s`);
  if (lockCheck.allowed) {
    console.error('❌ Locked client was wrongly allowed!');
    passedAll = false;
  }

  // Reset and verify successful recovery
  await resetPasscodeRateLimit(testIp, testId);
  const resetCheck = await checkPasscodeRateLimit(testIp, testId);
  console.log(`[After Reset] Client allowed: ${resetCheck.allowed}, Remaining: ${resetCheck.remainingAttempts}`);
  if (!resetCheck.allowed || resetCheck.remainingAttempts !== 5) {
    console.error('❌ Reset failed to restore full attempts!');
    passedAll = false;
  }

  // -------------------------------------------------------------
  // TEST 2: 6-LAYER ACCESS HIERARCHY & PREVIEW MODE EVALUATION
  // -------------------------------------------------------------
  console.log('\n--- TEST 2: 6-LAYER ACCESS HIERARCHY & PREVIEW MODE EVALUATION ---');

  // Layer 1: Unpublished Test
  const draftTest: any = {
    id: 'DRAFT_TEST_01',
    is_published: false,
    createdBy: 'teacher_123',
    creatorEmail: 'teacher@school.edu',
    visibility: 'private'
  };

  // Student trying to access draft test with ?preview=true -> MUST BE BLOCKED
  const studentPreviewEval = await testRepo.evaluateTestAccess(
    draftTest,
    { userId: 'student_999', userRole: 'user' },
    undefined,
    { preview: true }
  );
  console.log(`[Layer 1 Security] Student with preview=true -> Allowed: ${studentPreviewEval.allowed}, Reason: ${studentPreviewEval.reason}`);
  if (studentPreviewEval.allowed || studentPreviewEval.reason !== 'test_not_live') {
    console.error('❌ Student should NOT bypass is_published: false with preview=true!');
    passedAll = false;
  }

  // Guest trying to access draft test with ?preview=true -> MUST BE BLOCKED
  const guestPreviewEval = await testRepo.evaluateTestAccess(
    draftTest,
    { isGuest: true },
    undefined,
    { preview: true }
  );
  console.log(`[Layer 1 Security] Guest with preview=true -> Allowed: ${guestPreviewEval.allowed}, Reason: ${guestPreviewEval.reason}`);
  if (guestPreviewEval.allowed || guestPreviewEval.reason !== 'test_not_live') {
    console.error('❌ Guest should NOT bypass is_published: false with preview=true!');
    passedAll = false;
  }

  // Admin previewing draft test -> MUST BE ALLOWED
  const adminPreviewEval = await testRepo.evaluateTestAccess(
    draftTest,
    { userRole: 'admin' },
    undefined,
    { preview: true }
  );
  console.log(`[Layer 1 Admin Preview] Admin with preview=true -> Allowed: ${adminPreviewEval.allowed}, Reason: ${adminPreviewEval.reason}`);
  if (!adminPreviewEval.allowed) {
    console.error('❌ Admin with preview should be allowed!');
    passedAll = false;
  }

  // Creator previewing draft test -> MUST BE ALLOWED
  const creatorPreviewEval = await testRepo.evaluateTestAccess(
    draftTest,
    { userId: 'teacher_123', userRole: 'educator' },
    undefined,
    { preview: true }
  );
  console.log(`[Layer 1 Creator Preview] Creator with preview=true -> Allowed: ${creatorPreviewEval.allowed}, Reason: ${creatorPreviewEval.reason}`);
  if (!creatorPreviewEval.allowed) {
    console.error('❌ Creator with preview should be allowed!');
    passedAll = false;
  }

  // Layer 3: Allowed Users Whitelist
  const whitelistTest: any = {
    id: 'WHITELIST_TEST',
    is_published: true,
    allowedUsers: ['student_456', 'special@student.com', 'star_pupil'],
    visibility: 'private'
  };
  const whitelistedUserEval = await testRepo.evaluateTestAccess(whitelistTest, { userId: 'student_456' });
  const nonWhitelistedUserEval = await testRepo.evaluateTestAccess(whitelistTest, { userId: 'stranger_999' });
  console.log(`[Layer 3] Whitelisted user -> Allowed: ${whitelistedUserEval.allowed} | Non-whitelisted -> Allowed: ${nonWhitelistedUserEval.allowed}`);
  if (!whitelistedUserEval.allowed || nonWhitelistedUserEval.allowed) {
    console.error('❌ Whitelist layer mismatch!');
    passedAll = false;
  }

  // Layer 4: Allowed Groups / Cohorts
  const groupTest: any = {
    id: 'GROUP_TEST',
    is_published: true,
    allowedGroupIds: ['CLASS_10A', 'GRADE_10'],
    visibility: 'private'
  };
  const groupStudentEval = await testRepo.evaluateTestAccess(groupTest, { groups: ['CLASS_10A'] });
  const wrongGroupEval = await testRepo.evaluateTestAccess(groupTest, { groups: ['CLASS_12B'] });
  console.log(`[Layer 4] Group student -> Allowed: ${groupStudentEval.allowed} | Wrong group -> Allowed: ${wrongGroupEval.allowed}`);
  if (!groupStudentEval.allowed || wrongGroupEval.allowed) {
    console.error('❌ Group access layer mismatch!');
    passedAll = false;
  }

  // Layer 5: Passcode Access
  const passcodeTest: any = {
    id: 'PASSCODE_TEST',
    is_published: true,
    accessCode: 'SECRET2026',
    visibility: 'private'
  };
  const correctCodeEval = await testRepo.evaluateTestAccess(passcodeTest, {}, 'SECRET2026');
  const wrongCodeEval = await testRepo.evaluateTestAccess(passcodeTest, {}, 'WRONG_CODE');
  console.log(`[Layer 5] Correct code -> Allowed: ${correctCodeEval.allowed} | Wrong code -> Allowed: ${wrongCodeEval.allowed}`);
  if (!correctCodeEval.allowed || wrongCodeEval.allowed) {
    console.error('❌ Passcode access layer mismatch!');
    passedAll = false;
  }

  // Layer 6: Public Access
  const publicTest: any = {
    id: 'PUBLIC_TEST',
    is_published: true,
    visibility: 'public'
  };
  const publicGuestEval = await testRepo.evaluateTestAccess(publicTest, { isGuest: true });
  console.log(`[Layer 6] Public test for Guest -> Allowed: ${publicGuestEval.allowed}`);
  if (!publicGuestEval.allowed) {
    console.error('❌ Public test should be accessible to guests!');
    passedAll = false;
  }

  // -------------------------------------------------------------
  // TEST 3: GUEST & PREVIEW ATTEMPTS
  // -------------------------------------------------------------
  console.log('\n--- TEST 3: GUEST & PREVIEW ATTEMPT PERSISTENCE ---');

  // Verify preview attempt record creation
  const previewAttempt = await resultsRepo.createAttempt({
    userId: 'admin_user',
    testId: 'DRAFT_TEST_01',
    mode: 'train',
    isPreview: true
  });
  console.log(`[Preview Attempt] Created -> ID: ${previewAttempt.attemptId}, isPreview: ${previewAttempt.isPreview}`);
  if (previewAttempt.isPreview !== true) {
    console.error('❌ Preview attempt did not record isPreview: true!');
    passedAll = false;
  }

  // Verify guest train attempt
  const guestSessionId = 'guest_demo_session_' + Date.now();
  const guestTrainAttempt = await resultsRepo.createAttempt({
    userId: `guest_${guestSessionId}`,
    testId: 'PUBLIC_TEST',
    mode: 'train',
    isGuest: true,
    guestName: 'Nguyễn Văn Khách',
    guestSessionId
  });
  console.log(`[Guest Train Attempt] Created -> ID: ${guestTrainAttempt.attemptId}, isGuest: ${guestTrainAttempt.isGuest}, Name: ${guestTrainAttempt.guestName}`);
  if (!guestTrainAttempt.isGuest || guestTrainAttempt.guestName !== 'Nguyễn Văn Khách') {
    console.error('❌ Guest attempt record mismatch!');
    passedAll = false;
  }

  console.log('\n===============================================================');
  if (passedAll) {
    console.log('>>> ALL VERIFICATION SUITES (INCLUDING PREVIEW MODE) PASSED CLEANLY <<<');
    process.exit(0);
  } else {
    console.error('>>> SOME VERIFICATION SUITES FAILED <<<');
    process.exit(1);
  }
}

runVerification().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
