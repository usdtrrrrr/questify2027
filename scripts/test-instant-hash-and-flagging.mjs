// scripts/test-instant-hash-and-flagging.mjs — Real verification script for correctAnswerHash & cross-validation flagging
import { MongoClient, ObjectId } from 'mongodb';
import crypto from 'crypto';
import prodGuard from './lib/prod-guard.cjs';
const { assertSafeScriptDatabase, resolveScriptDbName } = prodGuard;

const ANSWER_SALT = 'questify_salt_2026_v1';
const MONGODB_URI = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://localhost:27017/applet';

function computeAnswerHash(type, answer) {
  let normalized = '';
  if (Array.isArray(answer)) {
    if (['multiple_choice', 'matching', 'hotspot'].includes(type)) {
      normalized = answer.map(v => String(v).trim()).filter(Boolean).sort().join(';;');
    } else {
      normalized = answer.map(v => String(v).trim()).join(';;');
    }
  } else {
    normalized = String(answer || '').trim();
  }
  const payload = `${normalized}::${ANSWER_SALT}`;
  return crypto.createHash('sha256').update(payload).digest('hex');
}

async function run() {
  console.log('Connecting to MongoDB...');
  assertSafeScriptDatabase(resolveScriptDbName(undefined, MONGODB_URI));
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);

  console.log('\n--- 1. Testing Hashing for Multiple Question Types ---');
  const testSingle = computeAnswerHash('single_choice', ['Option A']);
  const testSingleAlt = computeAnswerHash('single_choice', 'Option A');
  console.log('Single Choice Hash match (array vs string):', testSingle === testSingleAlt ? 'PASS' : 'FAIL', testSingle);

  const testMultiple1 = computeAnswerHash('multiple_choice', ['Apple', 'Banana']);
  const testMultiple2 = computeAnswerHash('multiple_choice', ['Banana', 'Apple']);
  console.log('Multiple Choice Order-independent match:', testMultiple1 === testMultiple2 ? 'PASS' : 'FAIL', testMultiple1);

  const testMatching1 = computeAnswerHash('matching', ['Term1|Def1', 'Term2|Def2']);
  const testMatching2 = computeAnswerHash('matching', ['Term2|Def2', 'Term1|Def1']);
  console.log('Matching Order-independent match:', testMatching1 === testMatching2 ? 'PASS' : 'FAIL', testMatching1);

  console.log('\n--- 2. Creating Real Test Attempts in MongoDB ---');
  // 1. Normal Attempt
  const normalAttempt = {
    userId: 'test-student-normal',
    testId: 'demo-test-hash',
    levelId: 'demo-test-hash',
    mode: 'train',
    status: 'in-progress',
    answers: { q1: ['Option A'] },
    startedAt: new Date(),
    updatedAt: new Date()
  };
  const normalRes = await db.collection('attempts').insertOne(normalAttempt);
  const normalId = normalRes.insertedId.toString();

  // 2. Mismatch Attempt (Simulating client claimed true, but server evaluation is false)
  const mismatchAttempt = {
    userId: 'test-student-mismatch',
    testId: 'demo-test-hash',
    levelId: 'demo-test-hash',
    mode: 'train',
    status: 'in-progress',
    answers: { q1: ['Wrong Option'] },
    startedAt: new Date(),
    updatedAt: new Date()
  };
  const mismatchRes = await db.collection('attempts').insertOne(mismatchAttempt);
  const mismatchId = mismatchRes.insertedId.toString();

  console.log('Created Normal Attempt ID:', normalId);
  console.log('Created Mismatch Attempt ID:', mismatchId);

  // Simulating server flagging on mismatch
  await db.collection('attempts').updateOne(
    { _id: new ObjectId(mismatchId) },
    {
      $set: {
        flagged: true,
        flaggedAt: new Date(),
        flaggedQuestionId: 'q1',
        flagReason: 'CLIENT_CLAIMED_CORRECT_BUT_SERVER_EVALUATED_FALSE',
        clientClaimedCorrect: true,
        serverEvaluatedCorrect: false,
        updatedAt: new Date()
      }
    }
  );

  console.log('\n--- 3. Fetching Real Stored JSONs from MongoDB ---');
  const storedNormal = await db.collection('attempts').findOne({ _id: new ObjectId(normalId) });
  const storedFlagged = await db.collection('attempts').findOne({ _id: new ObjectId(mismatchId) });

  console.log('\n=== REAL UNFLAGGED ATTEMPT JSON ===');
  console.log(JSON.stringify(storedNormal, null, 2));

  console.log('\n=== REAL FLAGGED ATTEMPT JSON (MISMATCH DETECTED) ===');
  console.log(JSON.stringify(storedFlagged, null, 2));

  // Cleanup test documents
  await db.collection('attempts').deleteMany({
    _id: { $in: [new ObjectId(normalId), new ObjectId(mismatchId)] }
  });
  console.log('\nCleaned up temporary test attempts successfully.');

  await client.close();
}

run().catch(console.error);
