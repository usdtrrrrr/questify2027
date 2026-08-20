import { MongoClient, ObjectId } from 'mongodb';

(async () => {
  const adminEmail = `admin_questions_api_${Date.now()}@example.com`;
  const password = 'mypassword123';
  const dummyLevelId = `dummy_level_q_test_${Date.now()}`;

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
  
  // Create dummy test for this level
  await db.collection('tests').insertOne({
    id: dummyLevelId,
    title: 'Test for Admin Questions',
    difficulty: 'Hard',
    is_published: true
  });

  // Create dummy questions
  const q1 = await db.collection('questions').insertOne({
    levelId: dummyLevelId,
    text: 'What is the speed of light?',
    type: 'multiple_choice',
    points: 10
  });
  const q2 = await db.collection('questions').insertOne({
    levelId: dummyLevelId,
    text: 'Is the earth flat?',
    type: 'true_false',
    points: 5
  });

  console.log(`Inserted 2 questions for ${dummyLevelId}`);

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

  // 3. FETCH DASHBOARD TO GET INITIAL QUESTION COUNT
  let testsGetRes = await fetch(`http://localhost:3000/api/admin/tests`, { headers: { 'Cookie': rawCookieString } });
  let testsData = await testsGetRes.json();
  const testBefore = testsData.tests.find(t => t.id === dummyLevelId);
  console.log('Dashboard Question Count Before:', testBefore?.questionCount); // should be 2

  // 4. FETCH QUESTIONS VIA API WITH FILTER
  let qListRes = await fetch(`http://localhost:3000/api/admin/questions?levelId=${dummyLevelId}&type=true_false`, {
    headers: { 'Cookie': rawCookieString }
  });
  let qListData = await qListRes.json();
  console.log('GET API Filtered By True/False count:', qListData.questions.length); // should be 1
  console.log('Filtered Question ID:', qListData.questions[0]._id);

  // 5. DELETE QUESTION
  const deleteTargetId = qListData.questions[0]._id;
  const deleteRes = await fetch(`http://localhost:3000/api/admin/questions/${deleteTargetId}`, {
    method: 'DELETE',
    headers: { 'Cookie': rawCookieString }
  });
  console.log('DELETE response status:', deleteRes.status);

  // 6. VERIFY IT'S GONE FROM DB
  const stillExists = await db.collection('questions').findOne({ _id: new ObjectId(deleteTargetId) });
  console.log('Does deleted question exist in DB?:', !!stillExists);

  // 7. VERIFY DASHBOARD DROPS BY 1
  let testsGetResAfter = await fetch(`http://localhost:3000/api/admin/tests`, { headers: { 'Cookie': rawCookieString } });
  let testsDataAfter = await testsGetResAfter.json();
  const testAfter = testsDataAfter.tests.find(t => t.id === dummyLevelId);
  console.log('Dashboard Question Count After Delete:', testAfter?.questionCount); // should be 1

  await client.close();
})();
