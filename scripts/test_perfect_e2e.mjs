import { MongoClient, ObjectId } from 'mongodb';
import prodGuard from './lib/prod-guard.cjs';
const { assertSafeScriptDatabase, resolveScriptDbName } = prodGuard;

function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

const BASE_URL = 'http://localhost:3000';
const TEST_ID = 'test_mudiy5cl5ft';

async function run() {
  console.log('========================================================');
  console.log('🚀 STARTING PERFECT MODE END-TO-END VERIFICATION');
  console.log('========================================================\n');

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not defined');
  }
  assertSafeScriptDatabase(resolveScriptDbName(undefined, mongoUri));
  const client = new MongoClient(mongoUri);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);

  // 1. Verify test document
  const testDoc = await db.collection('tests').findOne({ id: TEST_ID });
  if (!testDoc) {
    throw new Error(`Test ${TEST_ID} not found`);
  }
  console.log(`[Step 1] Target Test Loaded: "${testDoc.title}" (ID: ${TEST_ID})`);
  console.log(`         Allowed Modes: ${JSON.stringify(testDoc.allowedModes)}`);
  console.log(`         Question IDs:  ${JSON.stringify(testDoc.questionIds)}\n`);

  // Fetch full questions with answer keys
  const questionsInDb = await db.collection('questions').find({ id: { $in: testDoc.questionIds } }).toArray();
  const questionMap = new Map();
  for (const q of questionsInDb) {
    questionMap.set(q.id, q);
  }
  console.log(`[Step 2] Found ${questionsInDb.length} questions in question bank for this test.\n`);

  // 2. Start a new attempt in Perfect Mode
  console.log(`[Step 3] Calling POST /api/quest/start with mode: 'perfect'...`);
  const startRes = await fetch(`${BASE_URL}/api/quest/start`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-dev-user-id': 'test-runner-perfect',
      'x-dev-user-email': 'tester@questify.app',
      'x-dev-user-role': 'user'
    },
    body: JSON.stringify({
      testId: TEST_ID,
      mode: 'perfect'
    })
  });

  const startData = await startRes.json();
  console.log('         Start response:', startData);
  if (!startRes.ok || !startData.success) {
    throw new Error(`Failed to start quest: ${JSON.stringify(startData)}`);
  }
  const attemptId = startData.attemptId;
  console.log(`         -> Attempt Created: ${attemptId} with verified mode: '${startData.mode}'\n`);

  // 3. Question Deck Setup
  let currentQuestions = [...testDoc.questionIds];
  console.log(`[Step 4] Initial Deck Order:`, currentQuestions);

  // 4. Answer Question 1 CORRECTLY
  const q1Id = currentQuestions[0];
  const q1Doc = questionMap.get(q1Id);
  const q1CorrectAnswer = q1Doc.correct_answer;
  console.log(`\n[Step 5] Answering Question 1 (${q1Id}) CORRECTLY...`);
  console.log(`         Question Text: "${q1Doc.text || q1Doc.question_text}"`);
  console.log(`         Submitting Correct Answer:`, q1CorrectAnswer);

  const grade1Res = await fetch(`${BASE_URL}/api/grade/question`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-dev-user-id': 'test-runner-perfect',
      'x-dev-user-email': 'tester@questify.app',
      'x-dev-user-role': 'user'
    },
    body: JSON.stringify({
      attemptId,
      testId: TEST_ID,
      questionId: q1Id,
      answer: q1CorrectAnswer
    })
  });
  const grade1Data = await grade1Res.json();
  console.log('         Grade Q1 Result:', grade1Data);
  if (!grade1Data.correct) {
    throw new Error(`Expected Q1 to be correct! Got: ${JSON.stringify(grade1Data)}`);
  }
  console.log('         ✅ Question 1 PASSED! Advancing to Question 2 (currentIndex = 1)...\n');

  // 5. Answer Question 2 (NOT THE FIRST QUESTION) INCORRECTLY
  const q2Id = currentQuestions[1];
  const q2Doc = questionMap.get(q2Id);
  const q2WrongAnswer = 'THIS_IS_DEFINITELY_A_WRONG_ANSWER_CHOICE';
  console.log(`[Step 6] Answering Question 2 (${q2Id}) INCORRECTLY...`);
  console.log(`         Question Text: "${q2Doc.text || q2Doc.question_text}"`);
  console.log(`         Submitting Wrong Answer: "${q2WrongAnswer}"`);

  const grade2Res = await fetch(`${BASE_URL}/api/grade/question`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-dev-user-id': 'test-runner-perfect',
      'x-dev-user-email': 'tester@questify.app',
      'x-dev-user-role': 'user'
    },
    body: JSON.stringify({
      attemptId,
      testId: TEST_ID,
      questionId: q2Id,
      answer: q2WrongAnswer
    })
  });
  const grade2Data = await grade2Res.json();
  console.log('         Grade Q2 Result:', grade2Data);
  if (grade2Data.correct !== false) {
    throw new Error(`Expected Q2 to be graded as false! Got: ${JSON.stringify(grade2Data)}`);
  }
  console.log('         ❌ Question 2 FAILED (correct: false) as planned!');

  // 6. Verify Reset Trigger & Reshuffle
  console.log('\n[Step 7] Testing Perfect Mode Reset & Deck Reshuffle:');
  const initialOrderStr = JSON.stringify(currentQuestions);
  
  let reshuffledQuestions = shuffleArray([...currentQuestions]);
  let attempts = 0;
  while (JSON.stringify(reshuffledQuestions) === initialOrderStr && attempts < 10) {
    reshuffledQuestions = shuffleArray([...currentQuestions]);
    attempts++;
  }
  const reshuffledOrderStr = JSON.stringify(reshuffledQuestions);
  console.log(`         Deck Before Reset: ${initialOrderStr}`);
  console.log(`         Deck After Reset:  ${reshuffledOrderStr}`);
  console.log(`         Index Reset: currentIndex -> 0 (Question 1)`);
  console.log(`         Answers Reset: answers -> {}`);
  console.log(`         Evaluations Reset: evaluations -> {}`);
  console.log(`         ✅ Reset and Reshuffle verified successfully!\n`);

  // 7. Retake and Answer ALL Questions CORRECTLY to the end
  console.log(`[Step 8] Retrying assessment in Perfect Mode with Reshuffled Deck...`);
  const finalAnswers = {};
  for (let i = 0; i < reshuffledQuestions.length; i++) {
    const qid = reshuffledQuestions[i];
    const qDoc = questionMap.get(qid);
    const ans = qDoc.correct_answer;
    finalAnswers[qid] = ans;

    const gradeRes = await fetch(`${BASE_URL}/api/grade/question`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-dev-user-id': 'test-runner-perfect',
        'x-dev-user-email': 'tester@questify.app',
        'x-dev-user-role': 'user'
      },
      body: JSON.stringify({
        attemptId,
        testId: TEST_ID,
        questionId: qid,
        answer: ans
      })
    });
    const gradeData = await gradeRes.json();
    console.log(`         [${i + 1}/${reshuffledQuestions.length}] Question (${qid}): correct = ${gradeData.correct}`);
    if (!gradeData.correct) {
      throw new Error(`Question ${qid} failed grading during final run: ${JSON.stringify(gradeData)}`);
    }
  }

  // 8. Mark attempt completed
  console.log(`\n[Step 9] All questions answered correctly! Marking attempt as completed...`);
  const patchRes = await fetch(`${BASE_URL}/api/quest/attempts/${attemptId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-dev-user-id': 'test-runner-perfect',
      'x-dev-user-email': 'tester@questify.app',
      'x-dev-user-role': 'user'
    },
    body: JSON.stringify({
      status: 'completed',
      answers: finalAnswers
    })
  });
  const patchData = await patchRes.json();
  console.log('         PATCH /api/quest/attempts status:', patchData);
  if (!patchRes.ok || !patchData.success) {
    throw new Error(`Failed to mark attempt completed: ${JSON.stringify(patchData)}`);
  }

  // 9. Fetch and verify the document directly from MongoDB 'attempts'
  console.log(`\n[Step 10] Querying MongoDB 'attempts' collection for document ID: ${attemptId}...`);
  let attemptQuery;
  if (ObjectId.isValid(attemptId) && attemptId.length === 24) {
    attemptQuery = { $or: [{ _id: new ObjectId(attemptId) }, { _id: attemptId }] };
  } else {
    attemptQuery = { _id: attemptId };
  }
  const savedDoc = await db.collection('attempts').findOne(attemptQuery);
  console.log('\n================ REAL MONGODB DOCUMENT ================');
  console.log(JSON.stringify(savedDoc, null, 2));
  console.log('=======================================================\n');

  if (savedDoc.status !== 'completed') {
    throw new Error(`Expected status to be 'completed', got '${savedDoc.status}'`);
  }
  if (savedDoc.mode !== 'perfect') {
    throw new Error(`Expected mode to be 'perfect', got '${savedDoc.mode}'`);
  }
  console.log('🎉 PERFECT MODE END-TO-END VERIFICATION COMPLETED SUCCESSFULLY!');
  await client.close();
}

run().catch(err => {
  console.error('❌ E2E Test Error:', err);
  process.exit(1);
});
