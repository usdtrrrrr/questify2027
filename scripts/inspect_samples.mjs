import { MongoClient } from 'mongodb';
import prodGuard from './lib/prod-guard.cjs';
const { assertSafeScriptDatabase, resolveScriptDbName } = prodGuard;

async function run() {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://localhost:27017/applet';
  assertSafeScriptDatabase(resolveScriptDbName(undefined, uri));
  const client = new MongoClient(uri);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);

  console.log('--- Sample Test doc ---');
  const sampleTest = await db.collection('tests').findOne();
  console.log(JSON.stringify(sampleTest, null, 2));

  console.log('--- Sample Questions by type ---');
  const types = ['single_choice', 'multiple_choice', 'multiple_true_false', 'matching', 'ordering', 'hotspot'];
  for (const t of types) {
    const q = await db.collection('questions').findOne({ $or: [{ question_type: t }, { type: t }] });
    console.log('=== TYPE:', t, '===');
    console.log(q ? JSON.stringify(q, null, 2) : 'NONE FOUND');
  }

  const existingQa = await db.collection('tests').findOne({ title: /QA Test/i });
  if (existingQa) {
    console.log('Found existing QA test:', existingQa);
  }

  await client.close();
}

run().catch(console.error);
