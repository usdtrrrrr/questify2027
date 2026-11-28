import { connectToDatabase } from '../lib/repository/db';
import { categoryRepo } from '../lib/repository/category-repository';
import { userRepo } from '../lib/repository/user-repository';

async function runPrebuildDb(): Promise<void> {
  const hasMongoUri = Boolean(process.env.MONGODB_URI || process.env.DATABASE_URL);
  if (!hasMongoUri) {
    console.log('[prebuild-db] Chưa cấu hình MONGODB_URI -> bỏ qua bước ensureIndexes.');
    return;
  }

  console.log('[prebuild-db] Đang chạy ensureIndexes (idempotent)...');
  const { client, db } = await connectToDatabase();
  try {
    await categoryRepo.ensureIndexes();
    await userRepo.ensureIndexes();
    await db.collection('results').createIndex(
      { attemptId: 1 },
      {
        unique: true,
        partialFilterExpression: { attemptId: { $type: 'string' } },
        name: 'unique_attempt_id_idx',
      }
    );
    console.log(`[prebuild-db] Hoàn tất ensureIndexes trên database "${db.databaseName}".`);
  } finally {
    await client.close();
  }
}

runPrebuildDb().catch((err) => {
  const msg = err instanceof Error ? err.message : 'Unknown error';
  console.error('[prebuild-db] Lỗi khi chạy bước DB lúc build:', msg);
  process.exit(1);
});
