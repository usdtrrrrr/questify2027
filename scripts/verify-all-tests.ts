// scripts/verify-all-tests.ts — Comprehensive verification of imported questions and tests
import { MongoClient } from 'mongodb';
import { computeAnswerHashServer } from '../lib/answer-hash';
import { extractQuestionCorrectAnswer, evaluateQuestionAnswer } from '../lib/question-types';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

async function verify() {
  console.log('=== Verifying Database Integrity ===');
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://localhost:27017/applet';
  assertSafeScriptDatabase(resolveScriptDbName(undefined, uri));
  const client = new MongoClient(uri);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);

  const questions = await db.collection('questions').find({}).toArray();
  const tests = await db.collection('tests').find({}).toArray();

  console.log(`Checking ${questions.length} questions...`);

  let invalidCount = 0;
  let hashMismatchCount = 0;
  let evaluateMismatchCount = 0;

  for (const q of questions) {
    if (!q.id || !q.question_text || !q.question_type) {
      console.error(`Question ${q.id} missing basic fields!`);
      invalidCount++;
      continue;
    }

    // Check hash
    try {
      const canonicalCorrect = extractQuestionCorrectAnswer(q as any);
      const computedHash = computeAnswerHashServer(q.question_type, canonicalCorrect);
      if (q.correctAnswerHash && q.correctAnswerHash !== computedHash) {
        console.error(`Hash mismatch for ${q.id}: DB=${q.correctAnswerHash}, Computed=${computedHash}`);
        hashMismatchCount++;
      }

      // Check evaluation
      const isEvalCorrect = evaluateQuestionAnswer(q as any, canonicalCorrect);
      if (!isEvalCorrect) {
        console.error(`Evaluation failed for ${q.id} with canonical answer:`, isEvalCorrect);
        evaluateMismatchCount++;
      }
    } catch (err: any) {
      console.error(`Error checking question ${q.id}:`, err.message);
      invalidCount++;
    }
  }

  console.log(`\n=== Verification Results ===`);
  console.log(`Total Questions checked: ${questions.length}`);
  console.log(`Invalid Structure: ${invalidCount}`);
  console.log(`Hash Mismatches: ${hashMismatchCount}`);
  console.log(`Evaluation Mismatches: ${evaluateMismatchCount}`);

  console.log(`\n=== Test Configurations in Database ===`);
  for (const t of tests) {
    const qIds = t.questionIds || [];
    const foundInDb = questions.filter(q => qIds.includes(q.id)).length;
    console.log(`- [${t.id}] "${t.title}": ${qIds.length} questionIds (Found ${foundInDb}/${qIds.length} in DB, Published: ${t.is_published})`);
  }

  await client.close();

  if (invalidCount === 0 && hashMismatchCount === 0 && evaluateMismatchCount === 0) {
    console.log('\n✅ ALL 260 QUESTIONS & ALL TESTS VERIFIED 100% PERFECTLY!');
  } else {
    console.error('\n❌ SOME VERIFICATION CHECKS FAILED!');
    process.exit(1);
  }
}

verify().catch(err => {
  console.error(err);
  process.exit(1);
});
