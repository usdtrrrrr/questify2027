import { MongoClient } from 'mongodb';

(async () => {
  const email = `test_${Date.now()}@example.com`;
  const password = 'mypassword123';

  const signupRes = await fetch('http://localhost:3000/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  console.log('Signup status:', signupRes.status);

  console.log('--- MONGODB DOC ---');
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/applet';
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db();
  const userDoc = await db.collection('users').findOne({ email });
  console.log(JSON.stringify(userDoc, null, 2));
  await client.close();

  const csrfRes = await fetch('http://localhost:3000/api/auth/csrf');
  const csrfData = await csrfRes.json();
  
  let cookies = [];
  if (csrfRes.headers.getSetCookie) {
    cookies = csrfRes.headers.getSetCookie();
  } else {
    const raw = csrfRes.headers.get('set-cookie');
    if (raw) cookies = [raw];
  }
  
  let csrfCookie = '';
  for (const c of cookies) {
    if (c.includes('csrf-token')) csrfCookie = c.split(';')[0];
  }

  const signinParams = new URLSearchParams();
  signinParams.append('email', email);
  signinParams.append('password', password);
  signinParams.append('csrfToken', csrfData.csrfToken);
  signinParams.append('json', 'true');

  const signinRes = await fetch('http://localhost:3000/api/auth/callback/credentials', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Cookie': csrfCookie
    },
    body: signinParams.toString()
  });

  let sessionCookie = '';
  let signinCookies = [];
  if (signinRes.headers.getSetCookie) {
    signinCookies = signinRes.headers.getSetCookie();
  } else {
    const raw = signinRes.headers.get('set-cookie');
    if (raw) signinCookies = [raw];
  }
  for (const c of signinCookies) {
    if (c.includes('session-token')) sessionCookie = c.split(';')[0];
  }

  console.log('--- SESSION DATA ---');
  const sessionRes = await fetch('http://localhost:3000/api/auth/session', {
    headers: { 'Cookie': sessionCookie }
  });
  console.log(JSON.stringify(await sessionRes.json(), null, 2));

})();
