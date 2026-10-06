// scripts/clean-qa-analytics.ts — Script to cleanly wipe all QA seed data from database
import { MongoClient } from 'mongodb';

const MONGODB_URI = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://localhost:27017/applet';

export async function runClean(targetBatchId?: string) {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db();

  console.log('=====================================================');
  console.log('🧹 BẮT ĐẦU DỌN DẸP DỮ LIỆU QA SEED DATA');
  console.log('=====================================================');
  console.log(`📍 Môi trường kết nối: ${MONGODB_URI}`);

  const query: any = targetBatchId
    ? { seedBatchId: targetBatchId }
    : { isSeedData: true };

  console.log(`🎯 Tiêu chí xóa:`, query);

  const [delUsers, delAttempts, delResults] = await Promise.all([
    db.collection('users').deleteMany(query),
    db.collection('attempts').deleteMany(query),
    db.collection('results').deleteMany(query)
  ]);

  console.log(`✅ Đã xóa ${delUsers.deletedCount} tài khoản seed.`);
  console.log(`✅ Đã xóa ${delAttempts.deletedCount} attempts seed.`);
  console.log(`✅ Đã xóa ${delResults.deletedCount} results seed.`);
  console.log('🎉 Toàn bộ dữ liệu seed đã được dọn sạch hoàn toàn, không ảnh hưởng dữ liệu thật!');

  await client.close();
}

if (require.main === module) {
  const targetBatch = process.argv[2];
  runClean(targetBatch).catch(console.error);
}
