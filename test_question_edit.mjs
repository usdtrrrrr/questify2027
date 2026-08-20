import { MongoClient, ObjectId } from 'mongodb';

(async () => {
  const adminEmail = `admin_edit_q_${Date.now()}@example.com`;
  const password = 'mypassword123';
  const dummyLevelId = `dummy_lvl_edit_${Date.now()}`;

  // 1. SIGNUP
  await fetch('http://localhost:3000/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: adminEmail, password })
  });

  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/applet';
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db();
  
  // Make admin
  await db.collection('users').updateOne({ email: adminEmail }, { $set: { role: 'admin' } });

  // Create question
  const insertRes = await db.collection('questions').insertOne({
    levelId: dummyLevelId,
    question_text: 'Old text',
    text: 'Old text',
    type: 'multiple_choice',
    question_type: 'multiple_choice',
    category: 'Technology Basics',
    points: 1,
    explanation: 'Old explanation',
    required: false
  });
  const qId = insertRes.insertedId.toString();
  console.log('Inserted dummy question:', qId);

  // 2. SIGNIN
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

  // 3. BEFORE PATCH
  const docBefore = await db.collection('questions').findOne({ _id: new ObjectId(qId) });
  console.log('BEFORE Document:');
  console.log({
    text: docBefore.question_text,
    category: docBefore.category,
    points: docBefore.points
  });

  // 4. PATCH API
  const patchRes = await fetch(`http://localhost:3000/api/admin/questions/${qId}`, {
    method: 'PATCH',
    headers: { 
      'Cookie': rawCookieString,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      question_text: 'UPDATED TEXT!',
      category: 'Digital Citizenship',
      points: 100,
      explanation: 'UPDATED EXPLANATION',
      required: true
    })
  });
  console.log('PATCH Status:', patchRes.status);
  
  // 5. AFTER PATCH (from DB)
  const docAfter = await db.collection('questions').findOne({ _id: new ObjectId(qId) });
  console.log('AFTER Document (from DB):');
  console.log({
    text: docAfter.question_text,
    category: docAfter.category,
    points: docAfter.points,
    explanation: docAfter.explanation,
    required: docAfter.required
  });

  // Cleanup
  await db.collection('questions').deleteOne({ _id: new ObjectId(qId) });

  await client.close();
})();
