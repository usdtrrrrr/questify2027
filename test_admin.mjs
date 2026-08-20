import { MongoClient } from 'mongodb';

(async () => {
  const email = `test_admin_${Date.now()}@example.com`;
  const password = 'mypassword123';

  console.log('--- DIRECT MONGODB COUNTS ---');
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/applet';
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db();
  
  const testCount = await db.collection('tests').countDocuments();
  const qCount = await db.collection('questions').countDocuments();
  const resCount = await db.collection('results').countDocuments();
  const uCount = await db.collection('users').countDocuments();
  const roles = await db.collection('users').aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]).toArray();

  console.log(`Tests: ${testCount}, Questions: ${qCount}, Results: ${resCount}, Users: ${uCount}`);
  console.log('Roles:', JSON.stringify(roles));

  console.log('\n--- E2E ADMIN PAGE LOAD ---');
  // 1. SIGNUP
  await fetch('http://localhost:3000/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  // Upgrade role in DB to admin
  await db.collection('users').updateOne({ email }, { $set: { role: 'admin' } });
  await client.close();

  // 2. CSRF
  const csrfRes = await fetch('http://localhost:3000/api/auth/csrf');
  const csrfData = await csrfRes.json();
  let cookieHeader = csrfRes.headers.get('set-cookie') || '';
  
  // 3. SIGNIN
  const signinParams = new URLSearchParams();
  signinParams.append('email', email);
  signinParams.append('password', password);
  signinParams.append('csrfToken', csrfData.csrfToken);
  signinParams.append('json', 'true');

  const signinRes = await fetch('http://localhost:3000/api/auth/callback/credentials', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Cookie': cookieHeader
    },
    body: signinParams.toString(),
    redirect: 'manual'
  });

  const allCookies = [];
  if (cookieHeader) allCookies.push(cookieHeader);
  if (signinRes.headers.getSetCookie) {
    allCookies.push(...signinRes.headers.getSetCookie());
  }
  const rawCookieString = allCookies.map(c => c.split(';')[0]).join('; ');

  // 4. ATTEMPT TO ACCESS /admin
  const adminRes = await fetch('http://localhost:3000/admin', {
    headers: { 'Cookie': rawCookieString },
    redirect: 'manual'
  });
  
  console.log('Admin Page Status code:', adminRes.status);
  
  if (adminRes.status === 200) {
      const text = await adminRes.text();
      // Extract the numbers from the HTML to verify they match the DB counts
      const countsRegex = /<p class="text-2xl font-black text-\[#1E1B4B\]">(\d+)<\/p>/g;
      let match;
      const extractedNumbers = [];
      while ((match = countsRegex.exec(text)) !== null) {
          extractedNumbers.push(match[1]);
      }
      console.log('Extracted metric card numbers from HTML:', extractedNumbers.join(', '));
  } else if (adminRes.status >= 500) {
      console.log('Error Body:', await adminRes.text());
  }

})();
