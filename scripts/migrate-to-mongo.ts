import fs from 'fs';
import path from 'path';
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

// Load .env if present
dotenv.config();

async function migrate() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('ERROR: MONGODB_URI environment variable is not set.');
    process.exit(1);
  }

  console.log('Connecting to MongoDB...');
  assertSafeScriptDatabase(resolveScriptDbName(undefined, uri));
  const client = new MongoClient(uri);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);
  const collection = db.collection('questions');

  const dataDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    console.error('ERROR: data directory not found.');
    process.exit(1);
  }

  const files = fs.readdirSync(dataDir);
  const jsonFiles = files.filter(f => f.match(/^level\d+_gm_\d+\.json$/));

  console.log(`Found ${jsonFiles.length} level files. Clearing existing questions collection...`);
  await collection.deleteMany({}); // Start fresh

  let totalInserted = 0;

  for (const filename of jsonFiles) {
    const levelId = path.basename(filename, '.json');
    console.log(`Processing ${levelId}...`);
    
    const content = fs.readFileSync(path.join(dataDir, filename), 'utf-8');
    const questions = JSON.parse(content);
    
    // Add levelId to each question
    const docs = questions.map((q: any) => ({
      ...q,
      levelId
    }));

    if (docs.length > 0) {
      const result = await collection.insertMany(docs);
      console.log(`  Inserted ${result.insertedCount} questions for ${levelId}`);
      totalInserted += result.insertedCount;
    }
  }

  console.log(`\nMigration complete! Total questions inserted: ${totalInserted}`);
  await client.close();
}

migrate().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
