// lib/repository/db.ts — Database connection and initialization manager
import { MongoClient, Db } from 'mongodb';
import { ensureTestIndexes } from '@/lib/db/indexes';

let cachedClient: MongoClient | null = null;
let cachedDb: Db | null = null;
let indexesInitialized = false;

export async function connectToDatabase(): Promise<{ client: MongoClient; db: Db }> {
  if (cachedClient && cachedDb) {
    if (!indexesInitialized) {
      indexesInitialized = true;
      ensureTestIndexes(cachedDb).catch((err) => {
        console.warn('[MongoDB] Index creation deferred:', err?.message);
      });
    }
    return { client: cachedClient, db: cachedDb };
  }

  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://localhost:27017/applet';
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db();

  cachedClient = client;
  cachedDb = db;

  if (!indexesInitialized) {
    indexesInitialized = true;
    ensureTestIndexes(db).catch((err) => {
      console.warn('[MongoDB] Index creation deferred:', err?.message);
    });
  }

  return { client, db };
}
