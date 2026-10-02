// scripts/verify-access-hierarchy-and-guest.ts — Automated end-to-end verification of Access Hierarchy, Passcode Rate Limit & Guest Mode
import { testRepo, resultsRepo } from '../lib/repository';
import { checkPasscodeRateLimit, recordPasscodeAttempt, resetPasscodeRateLimit } from '../lib/rate-limiter';

async function runVerification() {
  console.log('===============================================================');
  console.log('STARTING VERIFICATION: ACCESS HIERARCHY, RATE LIMIT & GUEST MODE');
  console.log('===============================================================\n');

  let passedAll = true;

  // -------------------------------------------------------------
  // TEST 1: PASSCODE RATE LIMITING BRUTE-FORCE LOCKOUT
  // -------------------------------------------------------------
  console.log('--- TEST 1: PASSCODE RATE LIMITING (5 ATTEMPTS -> 60s LOCK) ---');
  const testIp = '192.168.1.99';
  const testId = 'TEST_RATE_LIMIT_DEMO';
  resetPasscodeRateLimit(testIp, testId);

  for (let i = 1; i <= 4; i++) {
    const res = recordPasscodeAttempt(testIp, testId, false);
    console.log(`[Attempt ${i}] Wrong passcode -> Allowed: ${res.allowed}, Locked: ${res.locked}, Remaining: ${res.remainingAttempts}`);
    if (res.locked || res.remainingAttempts !== 5 - i) {
      console.error(`❌ Attempt ${i} expected remaining ${5 - i}, got ${res.remainingAttempts}`);
      passedAll = false;
    }
  }

  // 5th attempt should trigger lock
  const fifthRes = recordPasscodeAttempt(testIp, testId, false);
  console.log(`[Attempt 5] Wrong passcode -> Allowed: ${fifthRes.allowed}, Locked: ${fifthRes.locked}, RetryAfter: ${fifthRes.retryAfterSeconds}s`);
  if (!fifthRes.locked || fifthRes.allowed || fifthRes.retryAfterSeconds < 55) {
    console.error('❌ 5th attempt failed to lock user!');
    passedAll = false;
  } else {
    console.log('✔ Passcode Rate-Limiter successfully locked client for 60 seconds after 5 failures.');
  }

  // Check state while locked
  const lockCheck = checkPasscodeRateLimit(testIp, testId);
  console.log(`[Lock Check] Client allowed: ${lockCheck.allowed}, RetryAfter: ${lockCheck.retryAfterSeconds}s`);
  if (lockCheck.allowed) {
    console.error('❌ Locked client was wrongly allowed!');
    passedAll = false;
  }

  // Reset and verify successful recovery
  resetPasscodeRateLimit(testIp, testId);
  const resetCheck = checkPasscodeRateLimit(testIp, testId);
  console.log(`[After Reset] Client allowed: ${resetCheck.allowed}, Remaining: ${resetCheck.remainingAttempts}`);
  if (!resetCheck.allowed || resetCheck.remainingAttempts !== 5) {
    console.error('❌ Reset failed to restore full attempts!');
    passedAll = false;
  }

  // -------------------------------------------------------------
  // TEST 2: 6-LAYER ACCESS HIERARCHY EVALUATION
  // -------------------------------------------------------------
  console.log('\n--- TEST 2: 6-LAYER ACCESS HIERARCHY EVALUATION ---');

  // Layer 1: Unpublished Test
  const draftTest: any = {
    id: 'DRAFT_TEST_01',
    is_published: false,
    createdBy: 'teacher_123',
    creatorEmail: 'teacher@school.edu',
    visibility: 'private'
  };

  const draftGuestEval = await testRepo.evaluateTestAccess(draftTest, { isGuest: true });
  console.log(`[Layer 1] Guest access to unpublished test -> Allowed: ${draftGuestEval.allowed}, Reason: ${draftGuestEval.reason}`);
  if (draftGuestEval.allowed || draftGuestEval.reason !== 'test_not_live') {
    console.error('❌ Guest should be blocked with test_not_live!');
    passedAll = false;
  }

  const draftAdminEval = await testRepo.evaluateTestAccess(draftTest, { userRole: 'admin' }, undefined, { preview: true });
  console.log(`[Layer 1] Admin preview to unpublished test -> Allowed: ${draftAdminEval.allowed}, Reason: ${draftAdminEval.reason}`);
  if (!draftAdminEval.allowed) {
    console.error('❌ Admin with preview should be allowed!');
    passedAll = false;
  }

  // Layer 2: Creator Ownership
  const creatorEval = await testRepo.evaluateTestAccess(draftTest, { userId: 'teacher_123' });
  console.log(`[Layer 2] Creator access -> Allowed: ${creatorEval.allowed}, Reason: ${creatorEval.reason}`);
  if (!creatorEval.allowed) {
    console.error('❌ Creator should be granted access!');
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
  // TEST 3: GUEST MODE RESTRICTIONS (TRAIN VS TEST MODE)
  // -------------------------------------------------------------
  console.log('\n--- TEST 3: GUEST MODE RESTRICTION (TRAIN VS TEST MODE) ---');

  // Verify guest can create Train mode attempt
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

  const fetchedAttempt = await resultsRepo.getAttemptById(guestTrainAttempt.attemptId);
  if (!fetchedAttempt || fetchedAttempt.isGuest !== true) {
    console.error('❌ Failed to retrieve guest attempt from repository!');
    passedAll = false;
  } else {
    console.log('✔ Guest attempt successfully persisted and retrieved.');
  }

  console.log('\n===============================================================');
  if (passedAll) {
    console.log('>>> ALL VERIFICATION SUITES PASSED CLEANLY WITH ZERO ERRORS <<<');
    process.exit(0);
  } else {
    console.error('>>> SOME VERIFICATION SUITES FAILED <<<');
    process.exit(1);
  }
  console.log('===============================================================');
}

runVerification().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
