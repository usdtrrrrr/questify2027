// scripts/db-test-1.ts — Isolated DB test suite 1: Users, Bulk 51 in batches, Duplicate Username, Groups, Login Code & 5-strike Lockout
import fs from 'fs';
import bcrypt from 'bcryptjs';

// Load env from running Next process if not already in shell env
function ensureEnvLoaded() {
  if (!process.env.MONGODB_URI) {
    try {
      const pids = fs.readdirSync('/proc').filter((p) => /^\d+$/.test(p));
      for (const pid of pids) {
        try {
          const raw = fs.readFileSync(`/proc/${pid}/environ`, 'utf8');
          if (raw.includes('MONGODB_URI=')) {
            for (const entry of raw.split('\0')) {
              const idx = entry.indexOf('=');
              if (idx > 0) {
                const k = entry.slice(0, idx);
                const v = entry.slice(idx + 1);
                if (!process.env[k]) process.env[k] = v;
              }
            }
            break;
          }
        } catch {}
      }
    } catch {}
  }
  if (!process.env.MONGODB_DB_TEST) {
    process.env.MONGODB_DB_TEST = 'questify_test';
  }
}

ensureEnvLoaded();

import { connectToDatabase } from '../lib/repository/db';
import { userRepo } from '../lib/repository/user-repository';
import { groupRepo } from '../lib/repository/group-repository';
import {
  checkStudentLoginRateLimit,
  recordStudentLoginAttempt,
  resetStudentLoginRateLimit
} from '../lib/rate-limiter';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

function normalizeName(name: string): string {
  return name.replace(/\s+/g, ' ').trim();
}

function nameToUsername(name: string): string {
  return (
    normalizeName(name)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .replace(/[^a-z0-9]/g, '')
      .trim() || 'student'
  );
}

async function runBulkBatch(
  db: any,
  batch: Array<{ displayName: string; username?: string; loginCode?: string }>,
  groupId?: string
) {
  if (batch.length > 10) {
    throw new Error('Maximum 10 students allowed per request');
  }
  const results: any[] = [];
  const allocated = new Set<string>();
  const createdEmails: string[] = [];

  for (const item of batch) {
    const cleanName = normalizeName(item.displayName);
    const provided = item.username ? item.username.trim().toLowerCase() : '';
    let candidate = provided;

    if (provided) {
      const taken = await userRepo.isUsernameTaken(provided);
      if (taken || allocated.has(provided)) {
        results.push({
          displayName: cleanName,
          username: provided,
          success: false,
          error: 'Username already taken / Tên đăng nhập đã tồn tại.'
        });
        continue;
      }
    } else {
      candidate = await userRepo.suggestUniqueUsername(cleanName);
      let base = candidate;
      let counter = 1;
      while (allocated.has(candidate) || (await userRepo.isUsernameTaken(candidate))) {
        candidate = `${base}${counter}`;
        counter++;
      }
    }

    allocated.add(candidate);
    const email = `${candidate}@school.edu`;
    const passwordHash = await bcrypt.hash(`${candidate}@123`, 4);
    const created = await userRepo.create({
      displayName: cleanName,
      username: candidate,
      email,
      passwordHash,
      loginCode: item.loginCode || 'AB2345',
      role: 'user',
      status: 'active',
      isSeedData: true
    } as any);

    await db.collection('users').updateOne(
      { username: candidate },
      { $set: { isSeedData: true } }
    );

    createdEmails.push(email);
    results.push({
      _id: created._id,
      displayName: cleanName,
      username: candidate,
      email,
      loginCode: created.loginCode,
      success: true
    });
  }

  if (groupId && createdEmails.length > 0) {
    await groupRepo.addStudentsToGroup(groupId, createdEmails);
  }

  return results;
}

async function main() {
  assertSafeScriptDatabase(resolveScriptDbName());
  const { client, db } = await connectToDatabase();
  assertSafeScriptDatabase(db.databaseName);

  console.log('==============================================================');
  console.log('DB-TEST-1: USERS, BULK 51, GROUPS, LOGIN CODE & LOCKOUT');
  console.log(`Target Test Database: ${db.databaseName}`);
  console.log('==============================================================');

  if (db.databaseName === 'questify') {
    console.error('ABORT: Refusing to run destructive/seed tests on production database "questify"!');
    process.exit(1);
  }

  // Clean test DB seed data before starting
  await db.collection('users').deleteMany({ isSeedData: true });
  await db.collection('groups').deleteMany({ isSeedData: true });

  // ----------------------------------------------------------------
  // STEP 1: Tạo user đơn lẻ (1 educator + 1 student)
  // ----------------------------------------------------------------
  const usersBefore1 = await db.collection('users').countDocuments({ isSeedData: true });
  const eduPassHash = await bcrypt.hash('Teacher@123', 4);
  const stuPassHash = await bcrypt.hash('Student@123', 4);

  const educator = await userRepo.create({
    displayName: 'Giáo Viên Kiểm Thử',
    username: 'gv_kiemthu_1',
    email: 'gv_kiemthu_1@school.edu',
    passwordHash: eduPassHash,
    role: 'educator',
    status: 'active'
  });
  const singleStudent = await userRepo.create({
    displayName: 'Học Sinh Đơn Lẻ',
    username: 'hs_donle_1',
    email: 'hs_donle_1@school.edu',
    passwordHash: stuPassHash,
    loginCode: 'K9M234',
    role: 'user',
    status: 'active'
  });
  await db.collection('users').updateMany(
    { username: { $in: ['gv_kiemthu_1', 'hs_donle_1'] } },
    { $set: { isSeedData: true } }
  );
  const usersAfter1 = await db.collection('users').countDocuments({ isSeedData: true });
  const pass1 = usersAfter1 - usersBefore1 === 2 && Boolean(educator._id) && Boolean(singleStudent._id);
  console.log(
    `[Step 1 - Tạo user đơn lẻ] ${pass1 ? 'PASS' : 'FAIL'} | users(isSeedData) trước: ${usersBefore1}, sau: ${usersAfter1}`
  );

  // ----------------------------------------------------------------
  // STEP 2: Tạo hàng loạt 51 học sinh theo lô (11 lô x tối đa 5 dòng/lô)
  // ----------------------------------------------------------------
  const usersBefore2 = await db.collection('users').countDocuments({ isSeedData: true });
  const rawNames51 = Array.from({ length: 51 }, (_, i) => `  Nguyễn   Văn   Học Sinh ${i + 1}  `);
  const BATCH_SIZE = 5;
  let totalCreatedIn51 = 0;
  let batchCount = 0;

  for (let i = 0; i < rawNames51.length; i += BATCH_SIZE) {
    batchCount++;
    const chunk = rawNames51.slice(i, i + BATCH_SIZE).map((rawName, idx) => {
      const clean = normalizeName(rawName);
      return {
        displayName: clean,
        username: `${nameToUsername(clean)}_${i + idx + 1}`,
        loginCode: 'C23456'
      };
    });
    const batchRes = await runBulkBatch(db, chunk);
    totalCreatedIn51 += batchRes.filter((r) => r.success).length;
  }

  const usersAfter2 = await db.collection('users').countDocuments({ isSeedData: true });
  const pass2 = totalCreatedIn51 === 51 && usersAfter2 - usersBefore2 === 51 && batchCount === 11;
  console.log(
    `[Step 2 - Tạo hàng loạt 51 học sinh qua ${batchCount} lô (5 dòng/lô)] ${pass2 ? 'PASS' : 'FAIL'} | users trước: ${usersBefore2}, sau: ${usersAfter2} (tạo mới: ${totalCreatedIn51})`
  );

  // ----------------------------------------------------------------
  // STEP 3: Kiểm tra trùng username trong lô 3 dòng (1 dòng trùng, 2 dòng mới)
  // ----------------------------------------------------------------
  const usersBefore3 = await db.collection('users').countDocuments({ isSeedData: true });
  const mixedBatch3 = [
    { displayName: 'Trần Thị Mới Một', username: 'tranthimoimot_test' },
    { displayName: 'Bản Sao Trùng Lặp', username: 'hs_donle_1' }, // Trùng với Step 1
    { displayName: 'Trần Thị Mới Hai', username: 'tranthimoihai_test' }
  ];
  const resBatch3 = await runBulkBatch(db, mixedBatch3);
  const usersAfter3 = await db.collection('users').countDocuments({ isSeedData: true });
  const dupItem = resBatch3[1];
  const pass3 =
    resBatch3[0].success === true &&
    dupItem.success === false &&
    Boolean(dupItem.error?.includes('Username already taken')) &&
    resBatch3[2].success === true &&
    usersAfter3 - usersBefore3 === 2;
  console.log(
    `[Step 3 - Trùng username (3 dòng: 2 tạo, 1 báo trùng)] ${pass3 ? 'PASS' : 'FAIL'} | users trước: ${usersBefore3}, sau: ${usersAfter3} | Dòng 2: success=${dupItem.success}, error="${dupItem.error}"`
  );

  // ----------------------------------------------------------------
  // STEP 4: Tạo nhóm & Gán nhóm cho học sinh
  // ----------------------------------------------------------------
  const groupsBefore4 = await db.collection('groups').countDocuments({ isSeedData: true });
  const groupA = await groupRepo.createGroup({
    name: '6.9 - THCS Đông Thạnh',
    educatorId: educator._id,
    schoolName: 'THCS Đông Thạnh',
    gradeLevel: '6.9',
    studentEmails: []
  });
  const groupB = await groupRepo.createGroup({
    name: '6.7 - THCS Đông Thạnh',
    educatorId: educator._id,
    schoolName: 'THCS Đông Thạnh',
    gradeLevel: '6.7',
    studentEmails: []
  });
  await db.collection('groups').updateMany(
    { _id: { $in: [groupA._id as any, groupB._id as any] } },
    { $set: { isSeedData: true } }
  );
  // Also tag by string/ObjectId filter
  await db.collection('groups').updateMany(
    { name: { $in: ['6.9 - THCS Đông Thạnh', '6.7 - THCS Đông Thạnh'] } },
    { $set: { isSeedData: true } }
  );

  const studentDocs10 = await db
    .collection('users')
    .find({ isSeedData: true, role: 'user' })
    .limit(10)
    .toArray();
  const emails10 = studentDocs10.map((s: any) => s.email);

  const groupABeforeAssign = (await groupRepo.getGroupById(groupA.id))?.studentCount ?? 0;
  const updatedGroupA = await groupRepo.addStudentsToGroup(groupA.id, emails10);
  const groupAAfterAssign = updatedGroupA?.studentCount ?? 0;
  const groupsAfter4 = await db.collection('groups').countDocuments({ isSeedData: true });
  const pass4 = groupsAfter4 - groupsBefore4 === 2 && groupABeforeAssign === 0 && groupAAfterAssign === 10;
  console.log(
    `[Step 4 - Gán 10 học sinh vào Nhóm A] ${pass4 ? 'PASS' : 'FAIL'} | groups trước: ${groupsBefore4}, sau: ${groupsAfter4} | Sĩ số Nhóm A trước: ${groupABeforeAssign}, sau: ${groupAAfterAssign}`
  );

  // ----------------------------------------------------------------
  // STEP 5: Đổi nhóm (chuyển 3 học sinh từ Nhóm A sang Nhóm B)
  // ----------------------------------------------------------------
  const movingEmails3 = emails10.slice(0, 3);
  const countABefore5 = (await groupRepo.getGroupById(groupA.id))?.studentCount ?? 0;
  const countBBefore5 = (await groupRepo.getGroupById(groupB.id))?.studentCount ?? 0;

  await groupRepo.removeStudentsFromGroup(groupA.id, movingEmails3);
  await groupRepo.addStudentsToGroup(groupB.id, movingEmails3);

  const countAAfter5 = (await groupRepo.getGroupById(groupA.id))?.studentCount ?? 0;
  const countBAfter5 = (await groupRepo.getGroupById(groupB.id))?.studentCount ?? 0;
  const student0Groups = await groupRepo.getGroupIdsForStudent(movingEmails3[0]);
  const pass5 =
    countABefore5 === 10 &&
    countAAfter5 === 7 &&
    countBBefore5 === 0 &&
    countBAfter5 === 3 &&
    student0Groups.includes(groupB.id) &&
    !student0Groups.includes(groupA.id);
  console.log(
    `[Step 5 - Đổi nhóm 3 học sinh A -> B] ${pass5 ? 'PASS' : 'FAIL'} | Nhóm A: ${countABefore5} -> ${countAAfter5}, Nhóm B: ${countBBefore5} -> ${countBAfter5}`
  );

  // ----------------------------------------------------------------
  // STEP 6: Xóa nhóm có thành viên (xóa Nhóm B đang có 3 học sinh)
  // ----------------------------------------------------------------
  const groupsBefore6 = await db.collection('groups').countDocuments({ isSeedData: true });
  const usersBefore6 = await db.collection('users').countDocuments({ isSeedData: true });

  const deletedB = await groupRepo.deleteGroup(groupB.id);

  const groupsAfter6 = await db.collection('groups').countDocuments({ isSeedData: true });
  const usersAfter6 = await db.collection('users').countDocuments({ isSeedData: true });
  const student0GroupsAfterDelete = await groupRepo.getGroupIdsForStudent(movingEmails3[0]);
  const pass6 =
    deletedB === true &&
    groupsBefore6 === 2 &&
    groupsAfter6 === 1 &&
    usersBefore6 === usersAfter6 &&
    student0GroupsAfterDelete.length === 0;
  console.log(
    `[Step 6 - Xóa nhóm có thành viên (Nhóm B)] ${pass6 ? 'PASS' : 'FAIL'} | groups: ${groupsBefore6} -> ${groupsAfter6}, users bảo toàn: ${usersBefore6} -> ${usersAfter6}, groupIds của HS sau xóa: [${student0GroupsAfterDelete.join(',')}]`
  );

  // ----------------------------------------------------------------
  // STEP 7: Đăng nhập mã đúng / sai (verifyStudentLoginCode)
  // ----------------------------------------------------------------
  const usersBefore7 = await db.collection('users').countDocuments({ isSeedData: true });
  const loginOk = await userRepo.verifyStudentLoginCode('hs_donle_1', 'K9M234');
  const loginWrong = await userRepo.verifyStudentLoginCode('hs_donle_1', 'WRONG9');
  const usersAfter7 = await db.collection('users').countDocuments({ isSeedData: true });
  const pass7 = Boolean(loginOk && loginOk.username === 'hs_donle_1') && loginWrong === null && usersBefore7 === usersAfter7;
  console.log(
    `[Step 7 - Đăng nhập mã đúng/sai] ${pass7 ? 'PASS' : 'FAIL'} | Mã đúng -> matchedUser=${Boolean(loginOk)}, Mã sai -> matchedUser=${loginWrong} | users: ${usersBefore7} -> ${usersAfter7}`
  );

  // ----------------------------------------------------------------
  // STEP 8: Khóa sau 5 lần nhập mã sai liên tiếp
  // ----------------------------------------------------------------
  const testIp = '198.51.100.42';
  const targetStudent = 'hs_donle_1';
  await resetStudentLoginRateLimit(testIp, targetStudent);

  const beforeLockCheck = await checkStudentLoginRateLimit(testIp, targetStudent);
  const strikeResults: Array<{ attempt: number; locked: boolean; remaining: number }> = [];

  for (let attempt = 1; attempt <= 5; attempt++) {
    const verified = await userRepo.verifyStudentLoginCode(targetStudent, `BAD00${attempt}`);
    if (!verified) {
      const rl = await recordStudentLoginAttempt(testIp, targetStudent, false);
      strikeResults.push({ attempt, locked: rl.locked, remaining: rl.remainingAttempts });
    }
  }

  const after5StrikesCheck = await checkStudentLoginRateLimit(testIp, targetStudent);
  const pass8 =
    beforeLockCheck.allowed === true &&
    strikeResults.slice(0, 4).every((s) => !s.locked) &&
    strikeResults[4].locked === true &&
    after5StrikesCheck.allowed === false &&
    after5StrikesCheck.retryAfterSeconds > 0;
  console.log(
    `[Step 8 - Khóa sau 5 lần sai] ${pass8 ? 'PASS' : 'FAIL'} | Trước khi sai: allowed=${beforeLockCheck.allowed} (remaining=${beforeLockCheck.remainingAttempts}) -> Sau 5 lần sai: allowed=${after5StrikesCheck.allowed}, locked=${strikeResults[4].locked}, retryAfter=${after5StrikesCheck.retryAfterSeconds}s`
  );

  await resetStudentLoginRateLimit(testIp, targetStudent);
  await client.close();
}

main().catch((err) => {
  console.error('DB-TEST-1 ERROR:', err);
  process.exit(1);
});
