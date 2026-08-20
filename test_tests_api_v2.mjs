import { MongoClient, ObjectId } from 'mongodb';

(async () => {
  const adminEmail = `admin_tests_api_v2_${Date.now()}@example.com`;
  const password = 'mypassword123';
  const dummyLevelId = `dummy_lvl_${Date.now()}`;

  // 1. SIGNUP ADMIN
  await fetch('http://localhost:3000/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: adminEmail, password })
  });

  // DB Setup
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/applet';
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db();
  
  // Make admin
  await db.collection('users').updateOne({ email: adminEmail }, { $set: { role: 'admin' } });
  const adminUser = await db.collection('users').findOne({ email: adminEmail });
  
  // Create dummy test
  const testRes = await db.collection('tests').insertOne({
    id: dummyLevelId,
    title: 'Dummy Test for API v2',
    difficulty: 'Easy',
    is_published: false,
    createdBy: adminUser._id.toString()
  });
  const testId = testRes.insertedId.toString();

  // Create dummy question
  await db.collection('questions').insertOne({
    levelId: dummyLevelId, // fixed from level_id
    text: 'What is 2+2?',
    correct_answer: '4'
  });

  console.log('Dummy test inserted with ID:', testId);
  console.log('Dummy question inserted for levelId:', dummyLevelId);

  // 2. SIGNIN ADMIN
  const csrfRes = await fetch('http://localhost:3000/api/auth/csrf');
  const csrfData = await csrfRes.json();
  let cookieHeader = csrfRes.headers.get('set-cookie') || '';
  
  const signinParams = new URLSearchParams();
  signinParams.append('email', adminEmail);
  signinParams.append('password', password);
  signinParams.append('csrfToken', csrfData.csrfToken);
  signinParams.append('json', 'true');

  const signinRes = await fetch('http://localhost:3000/api/auth/callback/credentials', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Cookie': cookieHeader
    },
    body: signinParams.toString()
  });

  const allCookies = [];
  if (cookieHeader) allCookies.push(cookieHeader);
  if (signinRes.headers.getSetCookie) {
    allCookies.push(...signinRes.headers.getSetCookie());
  }
  const rawCookieString = allCookies.map(c => c.split(';')[0]).join('; ');

  // 3. FETCH TESTS VIA API
  let testsGetRes = await fetch(`http://localhost:3000/api/admin/tests`, {
    headers: { 'Cookie': rawCookieString }
  });
  let testsData = await testsGetRes.json();
  const dummyInAPI = testsData.tests.find(t => t.id === dummyLevelId);
  console.log('GET API Test Data (should show 1 question):', dummyInAPI);

  // 4. PATCH is_published
  const patchRes = await fetch(`http://localhost:3000/api/admin/tests/${testId}`, {
    method: 'PATCH',
    headers: { 
      'Cookie': rawCookieString,
      'Content-Type': 'application/json' 
    },
    body: JSON.stringify({ is_published: true })
  });
  console.log('PATCH response status:', patchRes.status);
  
  let testsGetRes2 = await fetch(`http://localhost:3000/api/admin/tests`, {
    headers: { 'Cookie': rawCookieString }
  });
  let testsData2 = await testsGetRes2.json();
  console.log('GET API post-patch is_published:', testsData2.tests.find(t => t.id === dummyLevelId).is_published);

  // 5. DELETE
  const deleteRes = await fetch(`http://localhost:3000/api/admin/tests/${testId}`, {
    method: 'DELETE',
    headers: { 'Cookie': rawCookieString }
  });
  console.log('DELETE response status:', deleteRes.status);

  // 6. VERIFY ORPHANED QUESTION
  const qCount = await db.collection('questions').countDocuments({ levelId: dummyLevelId });
  console.log('Orphaned questions remaining in DB:', qCount);

  await client.close();
})();
