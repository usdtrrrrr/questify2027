import { MongoClient } from 'mongodb';

(async () => {
  const email = `test_${Date.now()}@example.com`;
  const password = 'mypassword123';

  // 1. SIGNUP
  await fetch('http://localhost:3000/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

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

  // Combine cookies from CSRF and SIGNIN
  const allCookies = [];
  if (cookieHeader) allCookies.push(cookieHeader);
  if (signinRes.headers.getSetCookie) {
    allCookies.push(...signinRes.headers.getSetCookie());
  }
  
  const rawCookieString = allCookies.map(c => c.split(';')[0]).join('; ');

  // 4. SESSION
  const sessionRes = await fetch('http://localhost:3000/api/auth/session', {
    headers: { 'Cookie': rawCookieString }
  });
  
  console.log(JSON.stringify(await sessionRes.json(), null, 2));
})();
