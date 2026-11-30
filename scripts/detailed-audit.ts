import { connectToDatabase } from '../lib/repository/db';
import { computeAnswerHashServer, computeAnswerHashClient } from '../lib/answer-hash';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

async function main() {
  assertSafeScriptDatabase(resolveScriptDbName());
  const { db } = await connectToDatabase();
  assertSafeScriptDatabase(db.databaseName);

  console.log('=== ITEM 1: PASSCODE UNIQUE INDEX ===');
  const testIndexes = await db.collection('tests').indexes();
  console.log('Full indexes on tests collection:');
  console.log(JSON.stringify(testIndexes, null, 2));

  console.log('\n=== ITEM 2: HASH CHECK ===');
  const sampleType = 'single_choice';
  const sampleAnswer = 'RAM';
  const serverHash = computeAnswerHashServer(sampleType, sampleAnswer);
  const clientHash = await computeAnswerHashClient(sampleType, sampleAnswer);
  console.log('Sample answer:', sampleAnswer, 'Type:', sampleType);
  console.log('Server hash:', serverHash);
  console.log('Client hash:', clientHash);
  console.log('Matches?:', serverHash === clientHash);

  console.log('\n=== ITEM 3: FLAG MISMATCH (NORMAL ATTEMPT) ===');
  const normalAttempts = await db.collection('attempts').find({
    status: { $in: ['completed', 'graded'] },
    isFlagged: { $ne: true },
    flagMismatch: { $ne: true }
  }).limit(2).toArray();
  console.log('Normal attempt count:', normalAttempts.length);
  if (normalAttempts.length > 0) {
    console.log(JSON.stringify(normalAttempts[0], null, 2));
  } else {
    const anyAttempt = await db.collection('attempts').findOne({});
    console.log('Any attempt:', JSON.stringify(anyAttempt, null, 2));
  }

  console.log('\n=== ITEM 10: PERFECT MODE TOTAL TIME SECONDS & RESET ===');
  const perfectAttempt = await db.collection('attempts').findOne({
    mode: 'perfect',
    resetCount: { $gt: 0 }
  });
  if (perfectAttempt) {
    console.log('Found perfect attempt with resetCount > 0:');
    console.log(JSON.stringify(perfectAttempt, null, 2));
  } else {
    const allPerfect = await db.collection('attempts').find({ mode: 'perfect' }).toArray();
    console.log('All perfect attempts found:', allPerfect.length);
    if (allPerfect.length > 0) {
      console.log(JSON.stringify(allPerfect[0], null, 2));
    }
  }

  console.log('\n=== ITEM 12: GMETRIX LEVEL 1 CSV IMPORT ===');
  const gmetrixTests = await db.collection('tests').find({
    $or: [
      { id: { $regex: /level1|gmetrix/i } },
      { title: { $regex: /level 1|gmetrix/i } }
    ]
  }).toArray();
  for (const t of gmetrixTests) {
    const qCount = await db.collection('questions').countDocuments({
      $or: [{ testId: t.id }, { levelId: t.id }, { levelId: t._id?.toString() }]
    });
    console.log(JSON.stringify({
      id: t.id,
      title: t.title,
      questionCountInDoc: t.questionCount,
      questionIdsLength: t.questionIds?.length,
      actualQuestionsInDB: qCount,
      createdAt: t.createdAt
    }, null, 2));
  }

  console.log('\n=== ITEM 13: QA TEST - ALL TYPES ===');
  const qaTest = await db.collection('tests').findOne({
    $or: [
      { title: { $regex: /QA Test - All Types/i } },
      { id: { $regex: /qa.*test/i } }
    ]
  });
  if (qaTest) {
    console.log('QA Test Document:');
    console.log(JSON.stringify({
      id: qaTest.id,
      title: qaTest.title,
      questionCount: qaTest.questionCount,
      questionIds: qaTest.questionIds
    }, null, 2));
    const questions = await db.collection('questions').find({
      $or: [
        { id: { $in: qaTest.questionIds || [] } },
        { _id: { $in: qaTest.questionIds || [] } },
        { testId: qaTest.id }
      ]
    }).toArray();
    console.log('Questions count for QA test:', questions.length);
    const types = questions.map((q: any) => ({
      id: q.id || q._id,
      type: q.question_type || q.type,
      text: (q.question_text || q.text || '').substring(0, 40)
    }));
    console.log('Question types breakdown:', JSON.stringify(types, null, 2));
  } else {
    console.log('QA Test not found');
  }

  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
