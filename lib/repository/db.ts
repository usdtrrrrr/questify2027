import { MongoClient, Db } from 'mongodb';

let cachedClient: MongoClient | null = null;
let cachedDb: Db | null = null;
let cachedDbName: string | undefined = undefined;

export async function connectToDatabase(): Promise<{ client: MongoClient; db: Db }> {
  const targetDbName =
    process.env.MONGODB_DB_TEST?.trim() ||
    process.env.MONGODB_DB?.trim() ||
    undefined;

  if (cachedClient && cachedDb && cachedDbName === targetDbName) {
    return { client: cachedClient, db: cachedDb };
  }

  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://localhost:27017/applet';
  const client = cachedClient || new MongoClient(uri);
  if (!cachedClient) {
    await client.connect();
    cachedClient = client;
  }

  const db = targetDbName ? client.db(targetDbName) : client.db();

  cachedDb = db;
  cachedDbName = targetDbName;
  return { client, db };
}
