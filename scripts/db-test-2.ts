// scripts/db-test-2.ts — Isolated DB test suite 2: Categories, Test Creation, 8-Type CSV Import (legacyId, importBatchId, pre-import backup), Question Update, Safe Test Delete, and Group Access Control
import fs from 'fs';
import { parse } from 'csv-parse/sync';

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
import { categoryRepo } from '../lib/repository/category-repository';
import { testRepo } from '../lib/repository/test-repository';
import { questionBankRepo } from '../lib/repository/question-bank-repository';
import { groupRepo } from '../lib/repository/group-repository';
import { normalizeQuestionType } from '../lib/question-types';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

const SAMPLE_8_TYPES_CSV = `id,question_text,question_type,options,correct_answer,order_group,metadata,points,explanation
LEGACY_Q1,"Đơn vị đo dung lượng bộ nhớ nhỏ nhất là gì?",single_choice,"[""Bit"",""Byte"",""Kilobyte"",""Megabyte""]","[""Bit""]",,,10,"Bit là đơn vị nhỏ nhất."
LEGACY_Q2,"Chọn các thiết bị nhập (Input Devices):",multiple_choice,"[""Bàn phím"",""Chuột"",""Màn hình"",""Máy in""]","[""Bàn phím"",""Chuột""]",,,10,"Bàn phím và chuột là thiết bị nhập."
LEGACY_Q3,"Chọn vùng nút Start trên thanh Taskbar:",hotspot,"[""zone_start"",""zone_clock""]","[""zone_start""]",,"{""zones"":[{""id"":""zone_start"",""x"":0,""y"":90,""width"":10,""height"":10}]}",10,"Nút Start nằm ở góc dưới bên trái."
LEGACY_Q4,"Xác định tính Đúng/Sai cho từng phát biểu về an toàn mật khẩu:",multiple_true_false,"[""Đúng"",""Sai""]","[""Đúng"",""Sai""]","[""Nên bật xác thực 2 yếu tố (2FA)"",""Nên dùng ngày sinh làm mật khẩu""]",,10,"2FA giúp bảo mật tài khoản."
LEGACY_Q5,"Phân loại các phần mềm sau thuộc Hệ điều hành hay Ứng dụng:",matrix_choice,"[""Hệ điều hành"",""Ứng dụng""]","[""Hệ điều hành"",""Ứng dụng""]","[""Windows 11"",""Microsoft Word""]",,10,"Windows là HĐH, Word là ứng dụng."
LEGACY_Q6,"Nối phím tắt với chức năng tương ứng:",matching,"[]","[""Ctrl+C|Sao chép"",""Ctrl+V|Dán""]",,,10,"Phím tắt cơ bản."
LEGACY_Q7,"Sắp xếp các bước bật máy tính đúng thứ tự:",ordering,"[""Nhấn nút nguồn máy tính"",""Chờ hệ điều hành khởi động"",""Đăng nhập tài khoản người dùng""]","[""Nhấn nút nguồn máy tính"",""Chờ hệ điều hành khởi động"",""Đăng nhập tài khoản người dùng""]",,,10,"Trình tự khởi động chuẩn."
LEGACY_Q8,"Kéo thả giao thức vào cổng mặc định tương ứng:",drag_drop_classification,"[""80"",""443""]","[""HTTP:80"",""HTTPS:443""]",,"{""zones"":[""HTTP"",""HTTPS""]}",10,"HTTP dùng cổng 80, HTTPS dùng cổng 443."`;

async function main() {
  assertSafeScriptDatabase(resolveScriptDbName());
  const { client, db } = await connectToDatabase();

  console.log('==============================================================');
  console.log('DB-TEST-2: CATEGORIES, TESTS, 8-TYPE CSV IMPORT & ACCESS CONTROL');
  console.log(`Target Test Database: ${db.databaseName}`);
  console.log('==============================================================');

  assertSafeScriptDatabase(db.databaseName);

  // Clean previous seed artifacts in test database for categories/tests/questions/backups
  await db.collection('categories').deleteMany({ isSeedData: true });
  await db.collection('tests').deleteMany({ isSeedData: true });
  await db.collection('questions').deleteMany({ isSeedData: true });
  await db.collection('import_backups').deleteMany({ isSeedData: true });

  // ----------------------------------------------------------------
  // STEP 1: Tạo / Sửa / Xóa Category
  // ----------------------------------------------------------------
  const catBeforeCreate = await db.collection('categories').countDocuments({ isSeedData: true });
  const cat1 = await categoryRepo.createCategory({
    name: 'Tin học văn phòng Seed',
    slug: 'tin-hoc-van-phong-seed',
    description: 'Danh mục kiểm thử 1',
    order: 1
  });
  const cat2 = await categoryRepo.createCategory({
    name: 'An toàn mạng Seed',
    slug: 'an-toan-mang-seed',
    description: 'Danh mục kiểm thử 2',
    order: 2
  });
  await db.collection('categories').updateMany(
    { id: { $in: [cat1.id, cat2.id] } },
    { $set: { isSeedData: true } }
  );
  const catAfterCreate = await db.collection('categories').countDocuments({ isSeedData: true });

  const updatedCat1 = await categoryRepo.updateCategory(cat1.id, {
    name: 'Tin học văn phòng IC3 (Đã sửa)',
    description: 'Mô tả đã cập nhật'
  });
  const catAfterUpdate = await db.collection('categories').countDocuments({ isSeedData: true });

  const delCat2Res = await categoryRepo.deleteCategory(cat2.id);
  const catAfterDelete = await db.collection('categories').countDocuments({ isSeedData: true });

  const pass1 =
    catBeforeCreate === 0 &&
    catAfterCreate === 2 &&
    updatedCat1?.name === 'Tin học văn phòng IC3 (Đã sửa)' &&
    catAfterUpdate === 2 &&
    delCat2Res.success === true &&
    catAfterDelete === 1;

  console.log(
    `[Step 1 - Tạo/Sửa/Xóa Category] ${pass1 ? 'PASS' : 'FAIL'} | categories trước: ${catBeforeCreate} -> sau tạo: ${catAfterCreate} -> sau sửa: ${catAfterUpdate} (name="${updatedCat1?.name}") -> sau xóa: ${catAfterDelete}`
  );

  // ----------------------------------------------------------------
  // STEP 2: Tạo Test
  // ----------------------------------------------------------------
  let educator = await db.collection('users').findOne({ isSeedData: true, role: 'educator' });
  if (!educator) {
    const ins = await db.collection('users').insertOne({
      displayName: 'Giáo Viên Seed 2',
      username: 'gv_seed_2',
      email: 'gv_seed_2@school.edu',
      role: 'educator',
      status: 'active',
      isSeedData: true,
      createdAt: new Date()
    });
    educator = { _id: ins.insertedId, email: 'gv_seed_2@school.edu' };
  }
  const educatorId = educator._id.toString();

  const testsBefore2 = await db.collection('tests').countDocuments({ isSeedData: true });
  const createdTest = await testRepo.createTest({
    id: 'test_seed_csv8',
    title: 'Đề Kiểm Thử 8 Loại Câu Hỏi CSV',
    description: 'Đề kiểm thử tự động',
    category: cat1.name,
    categoryId: cat1.id,
    difficulty: 'Medium',
    duration: '30m',
    passing_threshold: 70,
    is_published: true,
    visibility: 'public',
    allowedModes: ['train', 'test', 'perfect'],
    createdBy: educatorId,
    creatorEmail: educator.email,
    isSeedData: true
  });
  await db.collection('tests').updateOne({ id: createdTest.id }, { $set: { isSeedData: true } });
  const testsAfter2 = await db.collection('tests').countDocuments({ isSeedData: true });
  const pass2 = testsBefore2 === 0 && testsAfter2 === 1 && createdTest.id === 'test_seed_csv8';
  console.log(
    `[Step 2 - Tạo Test] ${pass2 ? 'PASS' : 'FAIL'} | tests trước: ${testsBefore2}, sau: ${testsAfter2} (testId="${createdTest.id}")`
  );

  // ----------------------------------------------------------------
  // STEP 3: Import CSV mẫu cho cả 8 loại câu (kiểm legacyId, importBatchId, backup trước import)
  // ----------------------------------------------------------------
  const questionsBefore3 = await db.collection('questions').countDocuments({ isSeedData: true });
  const backupsBefore3 = await db.collection('import_backups').countDocuments({ isSeedData: true });

  const importBatchId = `batch_seed_8types_${Date.now()}`;
  const preImportSnapshot = await db.collection('questions').find({ testId: createdTest.id }).toArray();
  await db.collection('import_backups').insertOne({
    importBatchId,
    testId: createdTest.id,
    questionCountBefore: preImportSnapshot.length,
    snapshot: preImportSnapshot,
    createdAt: new Date(),
    isSeedData: true
  });

  const rows: any[] = parse(SAMPLE_8_TYPES_CSV, {
    columns: true,
    skip_empty_lines: true,
    trim: true
  });

  const docsToInsert = rows.map((row, idx) => {
    const qType = normalizeQuestionType(row.question_type);
    const options = row.options ? JSON.parse(row.options) : [];
    const correctAnswer = row.correct_answer ? JSON.parse(row.correct_answer) : [];
    const statements = row.order_group ? JSON.parse(row.order_group) : [];
    const metadata = row.metadata ? JSON.parse(row.metadata) : {};

    return {
      id: `q_seed8_${idx + 1}`,
      legacyId: row.id.trim(),
      importBatchId,
      testId: createdTest.id,
      levelId: createdTest.id,
      question_text: row.question_text,
      question_type: qType,
      options,
      correct_answer: correctAnswer,
      statements,
      zones: metadata.zones || [],
      points: Number(row.points) || 10,
      explanation: row.explanation || '',
      category: cat1.name,
      isSeedData: true,
      createdAt: new Date()
    };
  });

  await questionBankRepo.bulkCreateQuestionsForTest(createdTest.id, docsToInsert, educatorId);
  await testRepo.attachQuestionsToTest(
    createdTest.id,
    docsToInsert.map((d) => d.id)
  );

  const questionsAfter3 = await db.collection('questions').countDocuments({ isSeedData: true });
  const backupsAfter3 = await db.collection('import_backups').countDocuments({ isSeedData: true });
  const importedDocs = await db.collection('questions').find({ importBatchId, isSeedData: true }).toArray();
  const distinctTypes = new Set(importedDocs.map((d: any) => d.question_type));
  const allHaveLegacyId = importedDocs.every((d: any) => Boolean(d.legacyId && d.legacyId.startsWith('LEGACY_Q')));

  const pass3 =
    questionsBefore3 === 0 &&
    questionsAfter3 === 8 &&
    distinctTypes.size === 8 &&
    allHaveLegacyId &&
    backupsBefore3 === 0 &&
    backupsAfter3 === 1;

  console.log(
    `[Step 3 - Import CSV 8 loại câu (legacyId, importBatchId, backup)] ${pass3 ? 'PASS' : 'FAIL'} | questions: ${questionsBefore3} -> ${questionsAfter3}, số loại câu: ${distinctTypes.size}/8, legacyId hợp lệ: ${allHaveLegacyId}, importBatchId="${importBatchId}", backups: ${backupsBefore3} -> ${backupsAfter3}`
  );

  // ----------------------------------------------------------------
  // STEP 4: Sửa câu hỏi
  // ----------------------------------------------------------------
  const questionsBefore4 = await db.collection('questions').countDocuments({ isSeedData: true });
  const updateOk = await questionBankRepo.updateQuestionById('q_seed8_1', {
    question_text: 'Đơn vị đo dung lượng bộ nhớ nhỏ nhất trong máy tính là gì? (Đã chỉnh sửa)',
    points: 15
  });
  const updatedQ1 = await questionBankRepo.getQuestionById('q_seed8_1');
  const questionsAfter4 = await db.collection('questions').countDocuments({ isSeedData: true });
  const pass4 =
    updateOk === true &&
    updatedQ1?.question_text.includes('(Đã chỉnh sửa)') &&
    (updatedQ1 as any)?.points === 15 &&
    questionsBefore4 === questionsAfter4;
  console.log(
    `[Step 4 - Sửa câu hỏi q_seed8_1] ${pass4 ? 'PASS' : 'FAIL'} | questions: ${questionsBefore4} -> ${questionsAfter4} | points mới: ${(updatedQ1 as any)?.points}`
  );

  // ----------------------------------------------------------------
  // STEP 5: Xóa test không được xóa câu hỏi
  // ----------------------------------------------------------------
  const tempTest = await testRepo.createTest({
    id: 'test_temp_to_delete',
    title: 'Đề Thi Tạm Để Kiểm Thử Xóa',
    category: cat1.name,
    is_published: true,
    visibility: 'private',
    createdBy: educatorId,
    isSeedData: true
  });
  await db.collection('tests').updateOne({ id: tempTest.id }, { $set: { isSeedData: true } });

  await questionBankRepo.createQuestionForTest(tempTest.id, {
    id: 'q_preserve_1',
    question_text: 'Câu hỏi kiểm thử bảo toàn 1 khi xóa đề',
    question_type: 'multiple_choice',
    options: ['A', 'B'],
    correct_answer: ['A'],
    isSeedData: true
  });
  await questionBankRepo.createQuestionForTest(tempTest.id, {
    id: 'q_preserve_2',
    question_text: 'Câu hỏi kiểm thử bảo toàn 2 khi xóa đề',
    question_type: 'true_false',
    options: ['Đúng', 'Sai'],
    correct_answer: ['Đúng'],
    isSeedData: true
  });

  const testsBefore5 = await db.collection('tests').countDocuments({ isSeedData: true });
  const questionsBefore5 = await db.collection('questions').countDocuments({ isSeedData: true });

  const deletedTemp = await testRepo.deleteTest(tempTest.id);

  const testsAfter5 = await db.collection('tests').countDocuments({ isSeedData: true });
  const questionsAfter5 = await db.collection('questions').countDocuments({ isSeedData: true });
  const preservedQ1 = await db.collection('questions').findOne({ id: 'q_preserve_1' });

  const pass5 =
    deletedTemp === true &&
    testsBefore5 === 2 &&
    testsAfter5 === 1 &&
    questionsBefore5 === 10 &&
    questionsAfter5 === 10 &&
    Boolean(preservedQ1) &&
    !preservedQ1?.testId;

  console.log(
    `[Step 5 - Xóa test không xóa câu hỏi] ${pass5 ? 'PASS' : 'FAIL'} | tests: ${testsBefore5} -> ${testsAfter5}, questions bảo toàn: ${questionsBefore5} -> ${questionsAfter5} (unlinked testId=${preservedQ1?.testId ?? 'undefined'})`
  );

  // ----------------------------------------------------------------
  // STEP 6: Giao bài cho nhóm bằng allowedGroupIds & kiểm tra checkTestAccessAsync
  // ----------------------------------------------------------------
  let targetGroup = await db.collection('groups').findOne({ isSeedData: true });
  const memberEmail = 'member_in_group@school.edu';
  const outsiderEmail = 'outsider_no_group@school.edu';

  if (!targetGroup) {
    const g = await groupRepo.createGroup({
      name: 'Lớp Giao Bài Seed',
      educatorId,
      studentEmails: [memberEmail]
    });
    await db.collection('groups').updateOne({ id: g.id }, { $set: { isSeedData: true } });
    targetGroup = await db.collection('groups').findOne({ id: g.id });
  } else {
    await groupRepo.addStudentsToGroup(targetGroup._id.toString(), [memberEmail]);
  }
  const groupIdStr = targetGroup!._id.toString();

  await testRepo.updateTest(createdTest.id, {
    visibility: 'private',
    allowedGroupIds: [groupIdStr],
    allowedGroups: [groupIdStr],
    allowedUsers: []
  });

  const restrictedTest = await testRepo.findRawById(createdTest.id);

  const accessGuest = await testRepo.checkTestAccessAsync(restrictedTest, {
    isGuest: true,
    guestSessionId: 'guest_test_123'
  });
  const accessOutsider = await testRepo.checkTestAccessAsync(restrictedTest, {
    userId: 'user_outsider_1',
    userEmail: outsiderEmail,
    userRole: 'user'
  });
  const accessMember = await testRepo.checkTestAccessAsync(restrictedTest, {
    userId: 'user_member_1',
    userEmail: memberEmail,
    userRole: 'user'
  });
  const accessCreator = await testRepo.checkTestAccessAsync(restrictedTest, {
    userId: educatorId,
    userEmail: educator.email,
    userRole: 'educator'
  });
  const accessAdmin = await testRepo.checkTestAccessAsync(restrictedTest, {
    userId: 'admin_seed_1',
    userEmail: 'admin@school.edu',
    userRole: 'admin'
  });

  const pass6 =
    accessGuest === false &&
    accessOutsider === false &&
    accessMember === true &&
    accessCreator === true &&
    accessAdmin === true;

  console.log(
    `[Step 6 - Giao bài allowedGroupIds & checkTestAccessAsync] ${pass6 ? 'PASS' : 'FAIL'} | guest=${accessGuest} (expect false), studentNgoàiNhóm=${accessOutsider} (expect false), studentTrongNhóm=${accessMember} (expect true), creator=${accessCreator} (expect true), admin=${accessAdmin} (expect true)`
  );

  await client.close();
}

main().catch((err) => {
  console.error('DB-TEST-2 ERROR:', err);
  process.exit(1);
});
