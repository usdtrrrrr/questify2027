import fs from 'fs';
import path from 'path';
import { MongoClient } from 'mongodb';
import { parse } from 'csv-parse/sync';
import dotenv from 'dotenv';

dotenv.config();

async function migrate() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('ERROR: MONGODB_URI environment variable is not set.');
    process.exit(1);
  }

  const csvPath = path.join(process.cwd(), 'data/raw/QUESTIFY_DATABASE_-_Tests.csv');
  if (!fs.existsSync(csvPath)) {
    console.error(`ERROR: File not found at ${csvPath}`);
    process.exit(1);
  }

  const fileContent = fs.readFileSync(csvPath, 'utf8');
  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true
  });

  const docs = records.map((record: any) => ({
    id: record.id,
    title: record.title,
    description: record.description,
    category: record.category,
    difficulty: record.difficulty,
    duration: record.duration,
    image_url: record.image_url,
    certificate_enabled: record.certificate_enabled.toUpperCase() === 'TRUE',
    passing_threshold: record.passing_threshold ? parseInt(record.passing_threshold, 10) : 0,
    tags: record.tags,
    subject: record.subject,
    grade_level: record.grade_level,
    is_published: record.is_published.toUpperCase() === 'TRUE'
  }));

  console.log('Connecting to MongoDB...');
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db();
  const collection = db.collection('tests');

  console.log(`Found ${docs.length} test records. Clearing existing tests collection...`);
  await collection.deleteMany({}); // Start fresh

  if (docs.length > 0) {
    const result = await collection.insertMany(docs);
    console.log(`\nMigration complete! Total tests inserted: ${result.insertedCount}`);
  }

  await client.close();
}

migrate().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
