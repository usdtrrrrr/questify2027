const { MongoClient } = require('mongodb');
const { assertSafeScriptDatabase, resolveScriptDbName } = require('./lib/prod-guard.cjs');

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/applet';

async function main() {
  assertSafeScriptDatabase(resolveScriptDbName(undefined, uri));
  const client = new MongoClient(uri);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);

  console.log('Connected to MongoDB');

  // 1. Find or create truongteach@gmail.com
  let truongUser = await db.collection('users').findOne({ email: 'truongteach@gmail.com' });
  if (!truongUser) {
    console.log('Creating admin user truongteach@gmail.com...');
    const insertRes = await db.collection('users').insertOne({
      email: 'truongteach@gmail.com',
      role: 'admin',
      displayName: 'Admin Truong',
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date()
    });
    truongUser = await db.collection('users').findOne({ _id: insertRes.insertedId });
  } else {
    console.log('Found user truongteach@gmail.com with ID:', truongUser._id.toString());
    await db.collection('users').updateOne(
      { _id: truongUser._id },
      {
        $set: {
          role: 'admin',
          status: 'active',
          updatedAt: new Date()
        }
      }
    );
  }

  const truongUserId = truongUser._id.toString();
  const truongEmail = 'truongteach@gmail.com';

  // 2. Update all tests
  const result = await db.collection('tests').updateMany(
    {},
    {
      $set: {
        createdBy: truongUserId,
        creatorEmail: truongEmail,
        createdByName: 'Admin',
        createdByAdmin: true,
        updatedAt: new Date()
      }
    }
  );

  console.log(`Successfully updated ${result.modifiedCount} tests (out of ${result.matchedCount} found).`);

  // 3. Verify all tests
  const allTests = await db.collection('tests').find({}).toArray();
  console.log(`Total tests in database now: ${allTests.length}`);
  allTests.forEach((t) => {
    console.log(`- Test [${t.id || t._id}]: "${t.title}" -> createdBy: ${t.createdBy}, creatorEmail: ${t.creatorEmail}`);
  });

  await client.close();
}

main().catch((err) => {
  console.error('Error running update script:', err);
  process.exit(1);
});
