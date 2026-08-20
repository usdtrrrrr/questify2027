import { MongoClient } from 'mongodb';

(async () => {
  const email = `test_edu_valid_${Date.now()}@example.com`;
  const password = 'mypassword123';

  // 1. SIGNUP
  await fetch('http://localhost:3000/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  // Upgrade role in DB
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/applet';
  const client = new MongoClient(uri);
  await client.connect();
  await client.db().collection('users').updateOne({ email }, { $set: { role: 'educator' } });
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

  // 4. ATTEMPT TO ACCESS /educator
  const eduRes = await fetch('http://localhost:3000/educator', {
    headers: { 'Cookie': rawCookieString },
    redirect: 'manual'
  });
  
  console.log('Status code:', eduRes.status);
  console.log('Redirect Location:', eduRes.headers.get('location'));
  
  if (eduRes.status === 200) {
      console.log('Page loaded successfully! First 200 chars:');
      const text = await eduRes.text();
      console.log(text.substring(0, 200));
  } else if (eduRes.status >= 500) {
      console.log('Error Body:', await eduRes.text());
  }

})();
