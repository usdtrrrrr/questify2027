// scripts/audit-check.ts — Audit verification script for DB indexes, hashes, attempts, tests, and analytics
import { connectToDatabase } from '../lib/repository/db';
import { computeAnswerHashServer, computeAnswerHashClient } from '../lib/answer-hash';
import { resultsRepo, testRepo, questionBankRepo } from '../lib/repository';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

async function runAudit() {
  console.log('=== STARTING AUDIT VERIFICATION ===');
  assertSafeScriptDatabase(resolveScriptDbName());
  const { db } = await connectToDatabase();
  assertSafeScriptDatabase(db.databaseName);

  // 1. Passcode unique index
  console.log('\n--- 1. PASSCODE UNIQUE INDEX ---');
  const testIndexes = await db.collection('tests').indexes();
  console.log('ALL TESTS INDEXES:');
  console.log(JSON.stringify(testIndexes, null, 2));

  // Also check if an index on accessCode or passcode exists
  const passcodeIndex = testIndexes.find((idx: any) => 
    (idx.key && (idx.key.accessCode !== undefined || idx.key.passcode !== undefined || idx.key['accessCodes.code'] !== undefined))
  );
  console.log('PASSCODE / ACCESS CODE INDEX FOUND:', passcodeIndex ? JSON.stringify(passcodeIndex) : 'NONE');

  // 2. Hash check (Client vs Server on sample answer)
  console.log('\n--- 2. HASH CHECK ---');
  const sampleType = 'single_choice';
  const sampleAnswer = 'RAM';
  const serverHash = computeAnswerHashServer(sampleType, sampleAnswer);
  const clientHash = await computeAnswerHashClient(sampleType, sampleAnswer);
  console.log('Sample Type:', sampleType);
  console.log('Sample Answer:', sampleAnswer);
  console.log('Server Hash:', serverHash);
  console.log('Client Hash:', clientHash);
  console.log('Hashes Match?:', serverHash === clientHash);

  // 3. Flag mismatch - 1 normal completed attempt without flags
  console.log('\n--- 3. NORMAL ATTEMPT NOT FLAGGED ---');
  const normalAttempt = await db.collection('attempts').findOne({
    $or: [{ flagMismatch: { $ne: true } }, { isFlagged: { $ne: true } }],
    status: { $in: ['completed', 'graded'] }
  });
  if (normalAttempt) {
    console.log('NORMAL ATTEMPT JSON:');
    console.log(JSON.stringify({
      _id: normalAttempt._id,
      attemptId: normalAttempt.attemptId,
      userId: normalAttempt.userId,
      testId: normalAttempt.testId,
      mode: normalAttempt.mode,
      status: normalAttempt.status,
      flagMismatch: normalAttempt.flagMismatch,
      isFlagged: normalAttempt.isFlagged,
      score: normalAttempt.score,
      totalTimeSeconds: normalAttempt.totalTimeSeconds,
      startedAt: normalAttempt.startedAt,
      completedAt: normalAttempt.completedAt
    }, null, 2));
  } else {
    // If no completed attempt exists, find any attempt or create one
    const anyAttempt = await db.collection('attempts').findOne({});
    console.log('ANY ATTEMPT FOUND:', anyAttempt ? JSON.stringify(anyAttempt, null, 2) : 'No attempts in DB');
  }

  // 10. Perfect mode attempt with resetCount > 0 and totalTimeSeconds
  console.log('\n--- 10. PERFECT MODE ATTEMPT WITH RESET ---');
  const perfectAttempt = await db.collection('attempts').findOne({
    mode: 'perfect',
    resetCount: { $gt: 0 }
  });
  if (perfectAttempt) {
    console.log('PERFECT ATTEMPT JSON:');
    console.log(JSON.stringify({
      _id: perfectAttempt._id,
      attemptId: perfectAttempt.attemptId,
      testId: perfectAttempt.testId,
      mode: perfectAttempt.mode,
      resetCount: perfectAttempt.resetCount,
      totalTimeSeconds: perfectAttempt.totalTimeSeconds,
      status: perfectAttempt.status,
      startedAt: perfectAttempt.startedAt,
      completedAt: perfectAttempt.completedAt
    }, null, 2));
  } else {
    const anyPerfect = await db.collection('attempts').findOne({ mode: 'perfect' });
    console.log('ANY PERFECT ATTEMPT:', anyPerfect ? JSON.stringify(anyPerfect, null, 2) : 'None');
  }

  // 12. GMetrix Level 1 CSV Test
  console.log('\n--- 12. GMETRIX LEVEL 1 TEST STATUS ---');
  const gmetrixTests = await db.collection('tests').find({
    $or: [
      { id: { $regex: /gmetrix|level.*1/i } },
      { title: { $regex: /gmetrix|level.*1/i } }
    ]
  }).toArray();
  console.log(`Found ${gmetrixTests.length} GMetrix Level 1 test(s):`);
  gmetrixTests.forEach(t => {
    console.log(JSON.stringify({
      id: t.id,
      title: t.title,
      questionCount: t.questionCount || (t.questionIds ? t.questionIds.length : 0),
      createdAt: t.createdAt
    }, null, 2));
  });

  const totalQuestions = await db.collection('questions').countDocuments();
  console.log('Total questions in database:', totalQuestions);

  // 13. Test "QA Test - All Types" with 6 question types
  console.log('\n--- 13. QA TEST - ALL TYPES ---');
  const qaTest = await db.collection('tests').findOne({
    $or: [
      { title: { $regex: /QA Test - All Types/i } },
      { id: { $regex: /qa.*test/i } }
    ]
  });
  if (qaTest) {
    console.log('QA TEST FOUND:');
    console.log(JSON.stringify({
      id: qaTest.id,
      title: qaTest.title,
      questionIds: qaTest.questionIds,
      questionCount: qaTest.questionCount
    }, null, 2));

    // Get questions
    const qIds = qaTest.questionIds || [];
    const questions = await db.collection('questions').find({
      $or: [
        { id: { $in: qIds } },
        { _id: { $in: qIds } },
        { testId: qaTest.id }
      ]
    }).toArray();
    console.log(`Found ${questions.length} questions for QA test. Distinct types:`);
    const types = Array.from(new Set(questions.map((q: any) => q.question_type || q.type)));
    console.log('Question types present:', types);
  } else {
    console.log('QA Test - All Types NOT FOUND');
  }

  // 15. Analytics Endpoints Verification
  console.log('\n--- 15. ANALYTICS ENDPOINTS VERIFICATION ---');
  const { getTestQuestionAnalytics } = await import('../lib/analytics/question-analytics');
  const { getStudentAnalytics } = await import('../lib/analytics/student-analytics');

  const testAnalytics = await getTestQuestionAnalytics('level1_gm_1');
  console.log('TEST QUESTION ANALYTICS RESPONSE:');
  console.log(JSON.stringify(testAnalytics, null, 2));

  // Find a student with attempts
  const anyUserWithAttempts = await db.collection('attempts').findOne({ status: 'completed' });
  if (anyUserWithAttempts) {
    const studentAnalytics = await getStudentAnalytics(anyUserWithAttempts.userId);
    console.log('STUDENT ANALYTICS RESPONSE:');
    console.log(JSON.stringify(studentAnalytics, null, 2));
  }

  console.log('\n=== AUDIT COMPLETED ===');
}

runAudit().then(() => process.exit(0)).catch(err => {
  console.error('Audit script failed:', err);
  process.exit(1);
});
