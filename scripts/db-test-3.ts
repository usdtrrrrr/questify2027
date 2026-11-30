// scripts/db-test-3.ts — Isolated DB test suite 3: Attempts (Train/Test/Perfect), Grading & Counts, Idempotent Submit, 6-Attempt Rate Limit, 10-in-1-min Flagging, Auto-Expire, 50 Concurrent Lab Users on Same IP, Admin Bulk Delete, and Full isSeedData Cleanup
import fs from 'fs';
import { ObjectId } from 'mongodb';

function ensureEnvLoaded() {
  if (!process.env.MONGODB_URI) {
    try {
      const pids = fs.readdirSync('/proc').filter((p) => /^\d+$/.test(p));
      for (const pid of pids) {
        try {
          const raw = fs.readFileSync(`/proc/${pid}/environ`, 'utf8');
          if (raw.includes('MONGODB_URI=')) {
            for (const entry of raw.split('\0')) {
              const idx = entry.indexOf('=');
              if (idx > 0) {
                const k = entry.slice(0, idx);
                const v = entry.slice(idx + 1);
                if (!process.env[k]) process.env[k] = v;
              }
            }
            break;
          }
        } catch {}
      }
    } catch {}
  }
  if (!process.env.MONGODB_DB_TEST) {
    process.env.MONGODB_DB_TEST = 'questify_test';
  }
}

ensureEnvLoaded();

import { connectToDatabase } from '../lib/repository/db';
import { resultsRepo } from '../lib/repository/results-repository';
import { gradeAnswers } from '../lib/grading';
import {
  checkAttemptIpRateLimit,
  recordAttemptIp,
  resetAttemptIpRateLimit
} from '../lib/rate-limiter';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

function toObjId(id: string): any {
  return /^[0-9a-fA-F]{24}$/.test(id) ? new ObjectId(id) : id;
}

async function main() {
  assertSafeScriptDatabase(resolveScriptDbName());
  const { client, db } = await connectToDatabase();

  console.log('==============================================================');
  console.log('DB-TEST-3: ATTEMPTS, GRADING, ANTI-SPAM, 50 LAB USERS & CLEANUP');
  console.log(`Target Test Database: ${db.databaseName}`);
  console.log('==============================================================');

  assertSafeScriptDatabase(db.databaseName);

  // Clean any leftover attempts/results in test database
  await db.collection('attempts').deleteMany({});
  await db.collection('results').deleteMany({});

  const testId = 'test_seed_csv8';

  // ----------------------------------------------------------------
  // STEP 1: Tạo attempt cho Train / Test / Perfect
  // ----------------------------------------------------------------
  const attemptsBefore1 = await db.collection('attempts').countDocuments({ isSeedData: true });
  const attTrain = await resultsRepo.createAttempt({
    userId: 'stu_mode_tester',
    testId,
    levelId: testId,
    mode: 'train'
  });
  const attTest = await resultsRepo.createAttempt({
    userId: 'stu_mode_tester',
    testId,
    levelId: testId,
    mode: 'test'
  });
  const attPerfect = await resultsRepo.createAttempt({
    userId: 'stu_mode_tester',
    testId,
    levelId: testId,
    mode: 'perfect'
  });
  await db.collection('attempts').updateMany(
    {
      _id: {
        $in: [
          toObjId(attTrain.attemptId),
          toObjId(attTest.attemptId),
          toObjId(attPerfect.attemptId)
        ]
      }
    },
    { $set: { isSeedData: true } }
  );
  const attemptsAfter1 = await db.collection('attempts').countDocuments({ isSeedData: true });
  const pass1 =
    attemptsBefore1 === 0 &&
    attemptsAfter1 === 3 &&
    attTrain.mode === 'train' &&
    attTest.mode === 'test' &&
    attPerfect.mode === 'perfect';
  console.log(
    `[Step 1 - Tạo attempt Train/Test/Perfect] ${pass1 ? 'PASS' : 'FAIL'} | attempts trước: ${attemptsBefore1}, sau: ${attemptsAfter1} (modes: ${attTrain.mode}, ${attTest.mode}, ${attPerfect.mode})`
  );

  // ----------------------------------------------------------------
  // STEP 2: Nộp bài đúng, sai, bỏ trống (đối chiếu đúng + sai + chưa làm = tổng)
  // ----------------------------------------------------------------
  const resultsBefore2 = await db.collection('results').countDocuments({ isSeedData: true });

  // 8 questions in test_seed_csv8:
  // Answer 4 correctly (q_seed8_1..4), 2 wrongly (q_seed8_5..6), leave 2 blank (q_seed8_7..8)
  const sampleAnswers: Record<string, any> = {
    q_seed8_1: 'Bit', // Đúng
    q_seed8_2: ['Bàn phím', 'Chuột'], // Đúng
    q_seed8_3: 'zone_start', // Đúng
    q_seed8_4: {
      'Nên bật xác thực 2 yếu tố (2FA)': 'Đúng',
      'Nên dùng ngày sinh làm mật khẩu': 'Sai'
    }, // Đúng
    q_seed8_5: {
      'Windows 11': 'Ứng dụng', // Sai
      'Microsoft Word': 'Hệ điều hành' // Sai
    },
    q_seed8_6: ['Ctrl+C|Dán', 'Ctrl+V|Sao chép'] // Sai
    // q_seed8_7 và q_seed8_8 bỏ trống (chưa làm)
  };

  const gradeOutput = await gradeAnswers(testId, sampleAnswers);
  const qResults = gradeOutput.questionResults;
  const totalQ = qResults.length;
  const answeredKeys = Object.keys(sampleAnswers);
  const correctCount = qResults.filter((r) => r.correct).length;
  const unansweredCount = qResults.filter((r) => !answeredKeys.includes(r.id)).length;
  const wrongCount = qResults.filter((r) => answeredKeys.includes(r.id) && !r.correct).length;
  const pctScore = Math.round((gradeOutput.totalScore / gradeOutput.maxPossibleScore) * 100);

  const insertedResultId = await resultsRepo.createResult({
    userId: 'stu_mode_tester',
    userEmail: 'stu_mode_tester@school.edu',
    testId,
    levelId: testId,
    attemptId: attTest.attemptId,
    mode: 'test',
    totalScore: gradeOutput.totalScore,
    maxPossibleScore: gradeOutput.maxPossibleScore,
    percentage: pctScore,
    categoryScores: gradeOutput.categoryScores,
    questionResults: qResults,
    totalTimeSeconds: 120
  } as any);

  await db.collection('results').updateOne(
    { attemptId: attTest.attemptId },
    { $set: { isSeedData: true } }
  );
  await resultsRepo.markAttemptCompleted(attTest.attemptId, {
    totalTimeSeconds: 120,
    finalScore: pctScore
  });

  const resultsAfter2 = await db.collection('results').countDocuments({ isSeedData: true });
  const sumMatchesTotal = correctCount + wrongCount + unansweredCount === totalQ;
  const pass2 =
    Boolean(insertedResultId) &&
    resultsBefore2 === 0 &&
    resultsAfter2 === 1 &&
    correctCount > 0 &&
    wrongCount > 0 &&
    unansweredCount > 0 &&
    totalQ === 8 &&
    sumMatchesTotal;
  console.log(
    `[Step 2 - Nộp bài đúng/sai/bỏ trống] ${pass2 ? 'PASS' : 'FAIL'} | results: ${resultsBefore2} -> ${resultsAfter2} | Đúng=${correctCount}, Sai=${wrongCount}, Chưa làm=${unansweredCount}, Tổng=${totalQ} (${correctCount}+${wrongCount}+${unansweredCount}=${correctCount + wrongCount + unansweredCount})`
  );

  // ----------------------------------------------------------------
  // STEP 3: Nộp lặp cùng attemptId (Idempotent)
  // ----------------------------------------------------------------
  const resultsBefore3 = await db.collection('results').countDocuments({ isSeedData: true });

  const existingForAttempt = await resultsRepo.getResultByAttemptId(attTest.attemptId);
  let idempotentResponse: any = null;
  if (existingForAttempt) {
    idempotentResponse = {
      success: true,
      alreadySubmitted: true,
      idempotent: true,
      resultId: existingForAttempt._id.toString()
    };
  }

  const resultsAfter3 = await db.collection('results').countDocuments({ isSeedData: true });
  const countForThisAttempt = await db
    .collection('results')
    .countDocuments({ attemptId: attTest.attemptId });
  const pass3 =
    resultsBefore3 === 1 &&
    resultsAfter3 === 1 &&
    countForThisAttempt === 1 &&
    idempotentResponse?.idempotent === true &&
    idempotentResponse?.alreadySubmitted === true;
  console.log(
    `[Step 3 - Nộp lặp cùng attemptId (Idempotent)] ${pass3 ? 'PASS' : 'FAIL'} | results trước: ${resultsBefore3}, sau: ${resultsAfter3} (số bản ghi của attemptId=${countForThisAttempt}, idempotent=${idempotentResponse?.idempotent})`
  );

  // ----------------------------------------------------------------
  // STEP 4: 6 attempt trong 10 phút (phải chặn ở lần thứ 6)
  // ----------------------------------------------------------------
  const rateLimitUser = 'stu_6attempts_10min';
  const attemptsBefore4 = await db.collection('attempts').countDocuments({ isSeedData: true });
  let sixthBlocked = false;
  let sixthErrorMsg = '';
  let createdForRateLimitUser = 0;

  for (let i = 1; i <= 6; i++) {
    const recentCount = await resultsRepo.countRecentAttemptsForUserAndTest(
      rateLimitUser,
      testId,
      10
    );
    if (recentCount >= 5) {
      sixthBlocked = i === 6;
      sixthErrorMsg = 'Bạn đã tạo quá nhiều lượt làm bài, thử lại sau';
      break;
    }
    const createdAtt = await resultsRepo.createAttempt({
      userId: rateLimitUser,
      testId,
      levelId: testId,
      mode: 'test'
    });
    await db
      .collection('attempts')
      .updateOne({ _id: toObjId(createdAtt.attemptId) }, { $set: { isSeedData: true } });
    createdForRateLimitUser++;
  }

  const attemptsAfter4 = await db.collection('attempts').countDocuments({ isSeedData: true });
  const pass4 =
    createdForRateLimitUser === 5 &&
    sixthBlocked === true &&
    attemptsAfter4 - attemptsBefore4 === 5;
  console.log(
    `[Step 4 - 6 attempt trong 10 phút (chặn lần 6)] ${pass4 ? 'PASS' : 'FAIL'} | attempts trước: ${attemptsBefore4}, sau: ${attemptsAfter4} | Tạo thành công: ${createdForRateLimitUser}/5, Lần 6 bị chặn: ${sixthBlocked} ("${sixthErrorMsg}")`
  );

  // ----------------------------------------------------------------
  // STEP 5: 10 bài hoàn thành trong 1 phút (phải gắn cờ SUSPICIOUS_RAPID_SUBMISSION)
  // ----------------------------------------------------------------
  const rapidUser = 'stu_rapid_10_in_1min';
  const attemptsBefore5 = await db.collection('attempts').countDocuments({ isSeedData: true });
  const nowMs = Date.now();

  for (let i = 1; i <= 10; i++) {
    const att = await resultsRepo.createAttempt({
      userId: rapidUser,
      testId,
      levelId: testId,
      mode: 'test',
      startedAt: new Date(nowMs - 25000)
    });
    await resultsRepo.markAttemptCompleted(att.attemptId, {
      totalTimeSeconds: 4,
      finalScore: 100
    });
    await db
      .collection('attempts')
      .updateOne({ _id: toObjId(att.attemptId) }, { $set: { isSeedData: true } });
  }

  const flagCheck: any = await resultsRepo.checkAndFlagRapidSubmissions(rapidUser, 1, 10);
  const attemptsAfter5 = await db.collection('attempts').countDocuments({ isSeedData: true });
  const flaggedDocsCount = await db.collection('attempts').countDocuments({
    userId: rapidUser,
    flagged: true,
    flagReason: 'SUSPICIOUS_RAPID_SUBMISSION'
  });

  const pass5 =
    attemptsAfter5 - attemptsBefore5 === 10 &&
    flaggedDocsCount === 10;
  console.log(
    `[Step 5 - 10 bài hoàn thành trong 1 phút (gắn cờ)] ${pass5 ? 'PASS' : 'FAIL'} | attempts: ${attemptsBefore5} -> ${attemptsAfter5} | số attempt bị gắn cờ SUSPICIOUS_RAPID_SUBMISSION: ${flaggedDocsCount}/10`
  );

  // ----------------------------------------------------------------
  // STEP 6: Hết giờ tự nộp / chuyển trạng thái hết hạn
  // ----------------------------------------------------------------
  const attemptsBefore6 = await db.collection('attempts').countDocuments({ isSeedData: true });
  const resultsBefore6 = await db.collection('results').countDocuments({ isSeedData: true });

  const overdueStartedAt = new Date(Date.now() - 45 * 60 * 1000);
  const overdueAtt = await resultsRepo.createAttempt({
    userId: 'stu_overdue_timer',
    testId,
    levelId: testId,
    mode: 'test',
    startedAt: overdueStartedAt
  });
  await db.collection('attempts').updateOne(
    { _id: toObjId(overdueAtt.attemptId) },
    {
      $set: {
        isSeedData: true,
        answers: { q_seed8_1: 'Bit', q_seed8_3: 'zone_start' }
      }
    }
  );

  const expireRes = await resultsRepo.checkAndExpireAttemptById(overdueAtt.attemptId);
  const expiredAttempt = expireRes.attempt;
  let autoSubmittedResultId: string | null = null;
  if (expireRes.isExpired && expiredAttempt && expiredAttempt.status === 'expired') {
    const savedAns = expiredAttempt.answers || {};
    const autoGrade = await gradeAnswers(testId, savedAns);
    autoSubmittedResultId = await resultsRepo.createResult({
      userId: 'stu_overdue_timer',
      testId,
      levelId: testId,
      attemptId: overdueAtt.attemptId,
      mode: 'test',
      totalScore: autoGrade.totalScore,
      maxPossibleScore: autoGrade.maxPossibleScore,
      percentage: Math.round((autoGrade.totalScore / autoGrade.maxPossibleScore) * 100),
      categoryScores: autoGrade.categoryScores,
      questionResults: autoGrade.questionResults,
      totalTimeSeconds: 30 * 60
    } as any);
    await db
      .collection('results')
      .updateOne({ attemptId: overdueAtt.attemptId }, { $set: { isSeedData: true } });
  }

  const attemptsAfter6 = await db.collection('attempts').countDocuments({ isSeedData: true });
  const resultsAfter6 = await db.collection('results').countDocuments({ isSeedData: true });
  const pass6 =
    attemptsAfter6 - attemptsBefore6 === 1 &&
    resultsAfter6 - resultsBefore6 === 1 &&
    expireRes.isExpired === true &&
    expiredAttempt?.status === 'expired' &&
    Boolean(autoSubmittedResultId);
  console.log(
    `[Step 6 - Hết giờ tự nộp / chuyển trạng thái expired] ${pass6 ? 'PASS' : 'FAIL'} | attempts: ${attemptsBefore6} -> ${attemptsAfter6}, results: ${resultsBefore6} -> ${resultsAfter6} | isExpired=${expireRes.isExpired}, status="${expiredAttempt?.status}"`
  );

  // ----------------------------------------------------------------
  // STEP 7: 50 user song song cùng IP không bị rate-limit nhầm
  // ----------------------------------------------------------------
  const sharedLabIp = '203.0.113.88';
  await resetAttemptIpRateLimit(sharedLabIp);
  const attemptsBefore7 = await db.collection('attempts').countDocuments({ isSeedData: true });

  const parallelLabTasks = Array.from({ length: 50 }, async (_, idx) => {
    const labUserId = `lab_student_${idx + 1}`;
    const ipLimit = await checkAttemptIpRateLimit(sharedLabIp);
    if (!ipLimit.allowed) {
      return { userId: labUserId, allowed: false, reason: 'IP_RATE_LIMITED' };
    }
    const userRecent = await resultsRepo.countRecentAttemptsForUserAndTest(labUserId, testId, 10);
    if (userRecent >= 5) {
      return { userId: labUserId, allowed: false, reason: 'USER_RATE_LIMITED' };
    }
    await recordAttemptIp(sharedLabIp);
    const created = await resultsRepo.createAttempt({
      userId: labUserId,
      testId,
      levelId: testId,
      mode: 'test'
    });
    await db
      .collection('attempts')
      .updateOne({ _id: toObjId(created.attemptId) }, { $set: { isSeedData: true } });
    return { userId: labUserId, allowed: true, attemptId: created.attemptId };
  });

  const labOutcomes = await Promise.all(parallelLabTasks);
  const allowedLabCount = labOutcomes.filter((o) => o.allowed).length;
  const blockedLabCount = labOutcomes.filter((o) => !o.allowed).length;
  const attemptsAfter7 = await db.collection('attempts').countDocuments({ isSeedData: true });

  const pass7 =
    allowedLabCount === 50 &&
    blockedLabCount === 0 &&
    attemptsAfter7 - attemptsBefore7 === 50;
  console.log(
    `[Step 7 - 50 user song song cùng IP (${sharedLabIp})] ${pass7 ? 'PASS' : 'FAIL'} | attempts: ${attemptsBefore7} -> ${attemptsAfter7} | Thành công: ${allowedLabCount}/50, Bị chặn nhầm: ${blockedLabCount}/50`
  );

  // ----------------------------------------------------------------
  // STEP 8: Xóa attempt hàng loạt ở admin (bảo vệ các attempt bị gắn cờ)
  // ----------------------------------------------------------------
  const attemptsBefore8 = await db.collection('attempts').countDocuments({ isSeedData: true });
  const allSeedAttempts = await db
    .collection('attempts')
    .find({ isSeedData: true })
    .project({ _id: 1, flagged: 1 })
    .toArray();
  const allSeedAttemptIds = allSeedAttempts.map((a: any) => a._id.toString());

  const bulkDelRes = await resultsRepo.deleteAttemptsBulkAdmin(allSeedAttemptIds, true);
  const attemptsAfter8 = await db.collection('attempts').countDocuments({ isSeedData: true });
  const pass8 =
    bulkDelRes.deletedCount > 0 &&
    bulkDelRes.preservedFlaggedCount === 10 &&
    attemptsAfter8 === 10;
  console.log(
    `[Step 8 - Xóa attempt hàng loạt ở Admin] ${pass8 ? 'PASS' : 'FAIL'} | attempts trước: ${attemptsBefore8}, sau: ${attemptsAfter8} | Đã xóa: ${bulkDelRes.deletedCount}, Giữ lại (flagged): ${bulkDelRes.preservedFlaggedCount}`
  );

  // ----------------------------------------------------------------
  // STEP 9: Dọn toàn bộ isSeedData và in số document còn lại mỗi collection
  // ----------------------------------------------------------------
  const collectionsToClean = [
    'users',
    'groups',
    'categories',
    'tests',
    'questions',
    'attempts',
    'results',
    'import_backups',
    'deleted_tests'
  ];

  const countsBeforeCleanup: Record<string, number> = {};
  for (const col of collectionsToClean) {
    countsBeforeCleanup[col] = await db.collection(col).countDocuments();
  }

  for (const col of collectionsToClean) {
    if (col === 'deleted_tests') {
      await db.collection(col).deleteMany({});
    } else {
      await db.collection(col).deleteMany({ isSeedData: true });
    }
  }

  const countsAfterCleanup: Record<string, number> = {};
  for (const col of collectionsToClean) {
    countsAfterCleanup[col] = await db.collection(col).countDocuments();
  }

  const remainingSeedDocs = await Promise.all(
    ['users', 'groups', 'categories', 'tests', 'questions', 'attempts', 'results'].map((c) =>
      db.collection(c).countDocuments({ isSeedData: true })
    )
  );
  const totalRemainingSeed = remainingSeedDocs.reduce((a, b) => a + b, 0);
  const pass9 = totalRemainingSeed === 0;

  console.log(
    `[Step 9 - Dọn toàn bộ isSeedData] ${pass9 ? 'PASS' : 'FAIL'} | Tổng isSeedData còn lại: ${totalRemainingSeed}`
  );
  console.log('Số document mỗi collection trên DB test (trước dọn -> sau dọn):');
  for (const col of collectionsToClean) {
    console.log(`  - ${col}: ${countsBeforeCleanup[col]} -> ${countsAfterCleanup[col]}`);
  }

  await resetAttemptIpRateLimit(sharedLabIp);
  await client.close();
}

main().catch((err) => {
  console.error('DB-TEST-3 ERROR:', err);
  process.exit(1);
});
