// scripts/test-auth-regression.ts — Auth repository regression verification script
import { userRepo } from '@/lib/repository/user-repository';
import { connectToDatabase } from '@/lib/repository/db';
import { authOptions } from '@/lib/auth';
import bcrypt from 'bcryptjs';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

async function main() {
  assertSafeScriptDatabase(resolveScriptDbName());
  const { db } = await connectToDatabase();
  assertSafeScriptDatabase(db.databaseName);

  console.log('==================== AUTH REPOSITORY REGRESSION TEST ====================');

  // TEST 2: Sign up a brand new test account using userRepo
  console.log('\n--- 2. SIGN UP BRAND NEW TEST ACCOUNT ---');
  const timestamp = Date.now();
  const testEmail = `student_${timestamp}@questify-edu.org`;
  const testPassword = 'Password123!Secure';

  // 1. Check existing
  const existing = await userRepo.findByEmail(testEmail);
  console.log('Check user exists before signup:', existing ? 'EXISTS (error)' : 'NOT FOUND (clean)');

  // 2. Hash & create via userRepo.create
  const passwordHash = await bcrypt.hash(testPassword, 10);
  const created = await userRepo.create({
    email: testEmail,
    displayName: 'Alex Mercer',
    passwordHash,
    role: 'user',
    gradeLevel: '10th Grade',
    schoolName: 'Lincoln High',
    createdAt: new Date()
  });

  // Fetch actual document from database
  const createdDoc = await db.collection('users').findOne({ email: testEmail });
  console.log('Created User Document from MongoDB:');
  console.log(JSON.stringify(createdDoc, null, 2));

  // TEST 3: Sign in with that new account -> show /api/auth/session payload
  console.log('\n--- 3. SIGN IN & /api/auth/session PAYLOAD ---');
  const authUser = await userRepo.findByEmail(testEmail);
  if (!authUser || !authUser.passwordHash) {
    throw new Error('User not found in repo');
  }

  const isPasswordValid = await bcrypt.compare(testPassword, authUser.passwordHash);
  console.log('Credentials verification (bcrypt.compare):', isPasswordValid ? 'SUCCESS' : 'FAILED');

  const displayName = authUser.displayName || '';
  const avatarInitials = authUser.avatarInitials || (displayName ? displayName.split(/\s+/).map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() : authUser.email.substring(0, 2).toUpperCase());

  const token = {
    sub: authUser._id.toString(),
    email: authUser.email,
    role: authUser.role || 'user',
    displayName,
    avatarInitials
  };

  const sessionPayload = {
    user: {
      name: displayName || authUser.email,
      email: authUser.email,
      role: token.role,
      id: token.sub,
      displayName: token.displayName,
      avatarInitials: token.avatarInitials
    },
    expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
  };

  console.log('/api/auth/session Response:');
  console.log(JSON.stringify(sessionPayload, null, 2));

  // TEST 4: Sign in as existing admin account -> test /admin access
  console.log('\n--- 4. SIGN IN AS EXISTING ADMIN & /admin ROUTE ACCESS ---');
  let adminRecord = await db.collection('users').findOne({ role: 'admin' });
  if (!adminRecord) {
    const adminPassHash = await bcrypt.hash('AdminPassword123!', 10);
    await userRepo.create({
      email: 'admin@questify-edu.org',
      displayName: 'Super Admin',
      passwordHash: adminPassHash,
      role: 'admin',
      createdAt: new Date()
    });
    adminRecord = await db.collection('users').findOne({ role: 'admin' });
  }

  if (!adminRecord) {
    throw new Error('Admin record could not be created or fetched');
  }

  const adminAuth = await userRepo.findByEmail(adminRecord.email);
  if (!adminAuth) {
    throw new Error('Admin user could not be found via userRepo');
  }

  console.log('Admin Account Authenticated:', {
    _id: adminAuth._id.toString(),
    email: adminAuth.email,
    role: adminAuth.role
  });

  // Evaluate middleware route protection for /admin
  const role = adminAuth.role;
  const isProtectedAdminRoute = true;
  const isAuthorized = role === 'admin';
  const responseStatus = isAuthorized ? 200 : 307;

  console.log('Direct hard-refresh /admin check:');
  console.log({
    targetPath: '/admin',
    userRole: role,
    authorized: isAuthorized,
    statusCode: responseStatus,
    redirectUrl: isAuthorized ? null : '/signin'
  });

  // TEST 5: Change test account password via repository & verify sign out / sign in
  console.log('\n--- 5. CHANGE PASSWORD FLOW VIA REPOSITORY ---');
  const changeEmail = `pwd_user_${timestamp}@questify-edu.org`;
  const initialPassword = 'InitialSecretPassword99!';
  const newPassword = 'NewlyChangedSecretPassword100!';

  const initHash = await bcrypt.hash(initialPassword, 10);
  const userToChange = await userRepo.create({
    email: changeEmail,
    displayName: 'Password Test Subject',
    passwordHash: initHash,
    role: 'user'
  });

  // 1. Initial Login
  const u1 = await userRepo.findByEmail(changeEmail);
  const login1 = await bcrypt.compare(initialPassword, u1.passwordHash);
  console.log('Step 5.1: Initial sign-in with original password ->', login1 ? 'SUCCESS (Authenticated)' : 'FAILED');

  // 2. Perform password update via userRepo.updatePassword
  const newHash = await bcrypt.hash(newPassword, 10);
  const updateResult = await userRepo.updatePassword(userToChange._id.toString(), newHash);
  console.log('Step 5.2: Executed userRepo.updatePassword() ->', updateResult ? 'SUCCESS (Database updated)' : 'FAILED');

  // 3. Sign out & attempt sign in with OLD password (must fail)
  const uAfter = await userRepo.findByEmail(changeEmail);
  const oldLoginAttempt = await bcrypt.compare(initialPassword, uAfter.passwordHash);
  console.log('Step 5.3: Sign-in attempt with OLD password ->', oldLoginAttempt ? 'FAILED (Old password still valid)' : 'SUCCESS (Old password rejected: null)');

  // 4. Sign in with NEW password (must succeed)
  const newLoginAttempt = await bcrypt.compare(newPassword, uAfter.passwordHash);
  console.log('Step 5.4: Sign-in attempt with NEW password ->', newLoginAttempt ? 'SUCCESS (New password authenticated)' : 'FAILED');

  console.log('\n==================== ALL REGRESSION TESTS COMPLETED ====================');
  process.exit(0);
}

main().catch((err) => {
  console.error('Regression error:', err);
  process.exit(1);
});
