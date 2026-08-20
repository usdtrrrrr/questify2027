import { MongoClient } from 'mongodb';
(async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/applet';
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db();
  
  // Clean up any rogue question types from previous tests
  await db.collection('questions').deleteMany({ type: "true_false" });
  await db.collection('questions').deleteMany({ question_type: "true_false" });
  
  console.log("Cleaned up rogue types");
  await client.close();
})();
