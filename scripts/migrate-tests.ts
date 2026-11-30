import fs from 'fs';
import path from 'path';
import { MongoClient } from 'mongodb';
import { parse } from 'csv-parse/sync';
import dotenv from 'dotenv';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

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
  }) as any[];

  const docs = records.map((record: any) => {
    const tagsSet = new Set<string>();
    if (record.tags) {
      record.tags.split(',').forEach((t: string) => { if (t.trim()) tagsSet.add(t.trim()); });
    }
    if (record.category && record.category.trim()) {
      tagsSet.add(record.category.trim());
    }
    if (record.grade_level && record.grade_level.trim()) {
      tagsSet.add(record.grade_level.trim());
    }

    return {
      id: record.id,
      title: record.title ? record.title.trim() : record.id,
      description: record.description || '',
      category: record.subject || (record.category && !/^(LV\d+|dev)/i.test(record.category) ? record.category : 'Technology Basics'),
      difficulty: record.difficulty || 'Medium',
      duration: record.duration || '40m',
      image_url: record.image_url,
      certificate_enabled: record.certificate_enabled?.toUpperCase() === 'TRUE',
      passing_threshold: record.passing_threshold ? parseInt(record.passing_threshold, 10) : 75,
      tags: Array.from(tagsSet),
      subject: record.subject,
      grade_level: record.grade_level,
      is_published: true,
      visibility: 'public',
      allowedModes: ['train', 'test']
    };
  });

  console.log('Connecting to MongoDB...');
  assertSafeScriptDatabase(resolveScriptDbName(undefined, uri));
  const client = new MongoClient(uri);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);
  const collection = db.collection('tests');

  const adminUser = await db.collection('users').findOne({ role: 'admin' });
  const adminId = adminUser ? adminUser._id.toString() : 'admin';
  const adminEmail = adminUser?.email || 'admin@example.com';

  console.log(`Upserting ${docs.length} test records...`);
  for (const doc of docs) {
    const isTargetGmTest = ['level1_gm_1', 'level1_gm_2', 'level2_gm_1', 'level2_gm_2'].includes(doc.id);
    const setPayload: any = {
      id: doc.id,
      title: doc.title,
      description: doc.description,
      category: doc.category,
      tags: doc.tags,
      difficulty: doc.difficulty,
      duration: doc.duration,
      passing_threshold: doc.passing_threshold,
      is_published: doc.is_published,
      updatedAt: new Date()
    };

    if (isTargetGmTest) {
      setPayload.createdBy = adminId;
      setPayload.creatorEmail = adminEmail;
      setPayload.createdByName = 'Admin';
    }

    await collection.updateOne(
      { $or: [{ id: doc.id }, { _id: doc.id }] },
      {
        $set: setPayload,
        $setOnInsert: {
          allowedUsers: [],
          accessCodes: [],
          allowedModes: ['train', 'test'],
          visibility: 'public',
          createdAt: new Date()
        }
      },
      { upsert: true }
    );
  }
  console.log(`\nMigration complete! Processed ${docs.length} tests.`);

  await client.close();
}

migrate().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
