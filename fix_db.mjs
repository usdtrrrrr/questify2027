import { MongoClient } from 'mongodb';

(async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/applet';
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db();
  
  // Delete questions missing levelId
  const result = await db.collection('questions').deleteMany({ levelId: { $exists: false } });
  console.log(`Deleted ${result.deletedCount} questions missing levelId`);
  
  // Delete tests missing id
  const result2 = await db.collection('tests').deleteMany({ id: { $exists: false } });
  console.log(`Deleted ${result2.deletedCount} tests missing id`);

  await client.close();
})();
