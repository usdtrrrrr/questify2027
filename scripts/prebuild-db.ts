import { getLoadBalanceConfig } from '../lib/load-balance-config';
import { connectToDatabase } from '../lib/repository/db';
import { categoryRepo } from '../lib/repository/category-repository';

async function runPrebuildDb(): Promise<void> {
  const { isPrimary } = getLoadBalanceConfig();

  if (!isPrimary) {
    console.log('Bỏ qua bước DB vì IS_PRIMARY!=true');
    return;
  }

  const hasMongoUri = Boolean(process.env.MONGODB_URI || process.env.DATABASE_URL);
  if (!hasMongoUri) {
    console.log('[prebuild-db] IS_PRIMARY=true nhưng chưa cấu hình MONGODB_URI -> bỏ qua kết nối DB.');
    return;
  }

  console.log('[prebuild-db] IS_PRIMARY=true -> Đang chạy ensureIndexes...');
  const { client, db } = await connectToDatabase();
  try {
    await categoryRepo.ensureIndexes();
    await db.collection('results').createIndex(
      { attemptId: 1 },
      {
        unique: true,
        sparse: true,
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
  console.error('[prebuild-db] Lỗi khi chạy bước DB lúc build:', err);
  process.exit(1);
});
