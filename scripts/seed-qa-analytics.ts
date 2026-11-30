// scripts/seed-qa-analytics.ts — Script generating realistic dummy attempts/results for analytics testing
import { MongoClient, ObjectId } from 'mongodb';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

const MONGODB_URI = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://localhost:27017/applet';

interface SeedUser {
  id: string;
  email: string;
  username: string;
  name: string;
  role: string;
  isSeedData: boolean;
  seedBatchId: string;
}

export async function runSeed() {
  assertSafeScriptDatabase(resolveScriptDbName(undefined, MONGODB_URI));
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);

  console.log('=====================================================');
  console.log('🚀 BẮT ĐẦU SEED DỮ LIỆU ATTEMPTS/RESULTS KIỂM THỬ');
  console.log('=====================================================');
  console.log(`📍 Database mục tiêu: ${db.databaseName}`);
  const isLocal = !MONGODB_URI.includes('mongodb+srv') && (MONGODB_URI.includes('localhost') || MONGODB_URI.includes('127.0.0.1'));
  console.log(`🛡️ Xác nhận an toàn: ${isLocal ? 'ĐANG CHẠY TRÊN DATABASE LOCAL / STAGING (AN TOÀN)' : 'DATABASE HOSTING'}`);

  const seedBatchId = `SEED_BATCH_${Date.now()}`;
  console.log(`🏷️ Batch ID: ${seedBatchId}\n`);

  // 1. TẠO 6 TÀI KHOẢN HỌC SINH GIẢ (QA SEED STUDENTS)
  console.log('--- BƯỚC 1: TẠO TÀI KHOẢN HỌC SINH GIẢ ---');
  const dummyUsers: SeedUser[] = [
    { id: 'usr_seed_1', email: 'qa_student_1@seed.test', username: 'qa_student_1', name: 'QA Seed Student 1', role: 'student', isSeedData: true, seedBatchId },
    { id: 'usr_seed_2', email: 'qa_student_2@seed.test', username: 'qa_student_2', name: 'QA Seed Student 2', role: 'student', isSeedData: true, seedBatchId },
    { id: 'usr_seed_3', email: 'qa_student_3@seed.test', username: 'qa_student_3', name: 'QA Seed Student 3', role: 'student', isSeedData: true, seedBatchId },
    { id: 'usr_seed_4', email: 'qa_student_4@seed.test', username: 'qa_student_4', name: 'QA Seed Student 4', role: 'student', isSeedData: true, seedBatchId },
    { id: 'usr_seed_5', email: 'qa_student_5@seed.test', username: 'qa_student_5', name: 'QA Seed Student 5', role: 'student', isSeedData: true, seedBatchId },
    { id: 'usr_seed_6', email: 'qa_student_6@seed.test', username: 'qa_student_6', name: 'QA Seed Student 6', role: 'student', isSeedData: true, seedBatchId },
  ];

  for (const u of dummyUsers) {
    await db.collection('users').updateOne(
      { email: u.email },
      {
        $set: {
          id: u.id,
          email: u.email,
          username: u.username,
          name: u.name,
          displayName: u.name,
          role: u.role,
          isSeedData: true,
          seedBatchId,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      },
      { upsert: true }
    );
  }
  console.log(`✅ Đã tạo/cập nhật ${dummyUsers.length} user giả riêng biệt (isSeedData: true).\n`);

  // 2. LẤY TẤT CẢ CÁC TEST ĐANG LIVE VÀ CÓ CÂU HỎI
  console.log('--- BƯỚC 2: QUÉT CÁC ĐỀ THI LIVE HIỆN CÓ ---');
  const liveTests = await db.collection('tests').find({
    is_published: { $ne: false },
    isLive: { $ne: false }
  }).toArray();

  const activeTestsToSeed: Array<{
    id: string;
    title: string;
    allowedModes: string[];
    questions: any[];
  }> = [];

  for (const t of liveTests) {
    const testId = t.id || t._id?.toString();
    const questions = await db.collection('questions').find({
      $or: [{ levelId: testId }, { testId }]
    }).toArray();

    if (questions.length > 0) {
      activeTestsToSeed.push({
        id: testId,
        title: t.title || t.name || testId,
        allowedModes: Array.isArray(t.allowedModes) && t.allowedModes.length > 0 ? t.allowedModes : ['test', 'train'],
        questions
      });
    }
  }

  console.log(`📋 Tìm thấy ${activeTestsToSeed.length} đề thi Live có câu hỏi sẵn sàng seed:`);
  activeTestsToSeed.forEach(t => console.log(`   • [${t.id}] ${t.title} (${t.questions.length} câu)`));
  console.log('');

  // 3. TẠO CÁC ATTEMPT VÀ RESULT THEO TỶ LỆ PHÂN BỔ THỰC TẾ
  console.log('--- BƯỚC 3: TIẾN HÀNH TẠO ATTEMPT & RESULT (12-16 lượt / đề thi) ---');
  let totalAttemptsCreated = 0;
  let totalResultsCreated = 0;
  const sampleResultsForReport: any[] = [];

  const now = Date.now();
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  for (const test of activeTestsToSeed) {
    const qList = test.questions;
    const qCount = qList.length;
    // Chỉ định 2 câu làm "câu khó/hay sai nhất" (designated hardest questions)
    const hardestQIndices = [
      Math.min(1, qCount - 1),
      Math.min(3, qCount - 1)
    ];

    // Seed 14 lượt thi cho mỗi test
    const attemptsCountForThisTest = 14;

    for (let i = 0; i < attemptsCountForThisTest; i++) {
      const student = dummyUsers[i % dummyUsers.length];

      // Phân bổ Mode: ~60% test, ~25% train, ~15% perfect (nếu test cho phép)
      let selectedMode: 'test' | 'train' | 'perfect' = 'test';
      const allowTrain = test.allowedModes.includes('train');
      const allowPerfect = test.allowedModes.includes('perfect');

      if (i % 5 === 3 && allowTrain) {
        selectedMode = 'train';
      } else if (i % 7 === 5 && allowPerfect) {
        selectedMode = 'perfect';
      } else if (!test.allowedModes.includes('test')) {
        selectedMode = (test.allowedModes[0] as any) || 'train';
      }

      const isOfficial = selectedMode === 'test';

      // Phân bổ điểm số tự nhiên:
      // i % 4 === 0: Điểm cao (85% - 100%)
      // i % 4 === 1 hoặc 2: Điểm trung bình (55% - 80%)
      // i % 4 === 3: Điểm thấp (20% - 45%)
      let targetScoreTier: 'high' | 'mid' | 'low';
      if (i % 4 === 0) targetScoreTier = 'high';
      else if (i % 4 === 3) targetScoreTier = 'low';
      else targetScoreTier = 'mid';

      // Thời gian hoàn thành rải đều trong 30 ngày gần đây
      // (để biểu đồ xu hướng theo ngày có dao động tự nhiên)
      const dayOffset = Math.floor((i / attemptsCountForThisTest) * 28) + (i % 3);
      const completionTimeMs = now - dayOffset * ONE_DAY_MS - Math.floor(Math.random() * 3600000);
      const completedAt = new Date(completionTimeMs);
      const durationSeconds = 600 + Math.floor(Math.random() * 900); // 10-25 phút
      const startedAt = new Date(completionTimeMs - durationSeconds * 1000);

      // Xây dựng câu trả lời và đánh giá cho từng câu hỏi
      const answers: Record<string, any> = {};
      const evaluations: Record<string, { correct: boolean }> = {};
      const questionResults: any[] = [];
      let totalScore = 0;

      qList.forEach((q, qIdx) => {
        const qId = q.id || q._id?.toString();
        const correctAnswer = q.correct_answer !== undefined ? q.correct_answer : (q.options ? q.options[0] : 'True');
        
        let shouldBeCorrect = false;
        const isHardestQ = hardestQIndices.includes(qIdx);

        if (isHardestQ) {
          // 2 câu hay sai nhất: tỷ lệ sai lên đến 80%
          shouldBeCorrect = Math.random() < 0.20;
        } else {
          // Các câu khác: tỷ lệ đúng theo mức điểm
          if (targetScoreTier === 'high') {
            shouldBeCorrect = Math.random() < 0.90;
          } else if (targetScoreTier === 'mid') {
            shouldBeCorrect = Math.random() < 0.65;
          } else {
            shouldBeCorrect = Math.random() < 0.35;
          }
        }

        let userAns: any = correctAnswer;
        if (!shouldBeCorrect) {
          // Sinh câu trả lời sai
          if (Array.isArray(q.options) && q.options.length > 1) {
            const wrongOptions = q.options.filter((opt: any) => JSON.stringify(opt) !== JSON.stringify(correctAnswer));
            userAns = wrongOptions.length > 0 ? wrongOptions[i % wrongOptions.length] : 'WRONG_ANSWER';
          } else if (typeof correctAnswer === 'string' && (correctAnswer.toLowerCase() === 'true' || correctAnswer.toLowerCase() === 'đúng')) {
            userAns = 'False';
          } else if (typeof correctAnswer === 'string' && (correctAnswer.toLowerCase() === 'false' || correctAnswer.toLowerCase() === 'sai')) {
            userAns = 'True';
          } else {
            userAns = 'Sai lựa chọn';
          }
        }

        const isCorrect = shouldBeCorrect;
        if (isCorrect) totalScore += 1;

        answers[qId] = userAns;
        evaluations[qId] = { correct: isCorrect };
        questionResults.push({
          questionId: qId,
          type: q.type || 'single_choice',
          category: q.category || 'General',
          userAnswer: userAns,
          correctAnswer,
          isCorrect,
          points: isCorrect ? 1 : 0
        });
      });

      const maxPossibleScore = qCount;
      const percentage = maxPossibleScore > 0 ? Math.round((totalScore / maxPossibleScore) * 100) : 0;
      const attemptId = 'att_' + new ObjectId().toString();

      // Lưu document vào collection 'attempts'
      const attemptDoc = {
        _id: new ObjectId(attemptId.slice(4)),
        id: attemptId,
        attemptId,
        userId: student.id,
        userEmail: student.email,
        userName: student.name,
        testId: test.id,
        levelId: test.id,
        mode: selectedMode,
        status: 'completed',
        answers,
        evaluations,
        totalTimeSeconds: durationSeconds,
        isOfficial,
        isSeedData: true,
        seedBatchId,
        startedAt,
        completedAt,
        updatedAt: completedAt
      };

      await db.collection('attempts').insertOne(attemptDoc);
      totalAttemptsCreated++;

      // Lưu document vào collection 'results'
      const resultDoc = {
        attemptId,
        userId: student.id,
        userEmail: student.email,
        userName: student.name,
        candidateName: student.name,
        testId: test.id,
        levelId: test.id,
        testTitle: test.title,
        mode: selectedMode,
        totalScore,
        maxPossibleScore,
        percentage,
        isPassed: percentage >= 70,
        passingThreshold: 70,
        questionResults,
        totalTimeSeconds: durationSeconds,
        isOfficial,
        isSeedData: true,
        seedBatchId,
        submittedAt: completedAt,
        createdAt: completedAt
      };

      await db.collection('results').insertOne(resultDoc);
      totalResultsCreated++;

      if (sampleResultsForReport.length < 3) {
        sampleResultsForReport.push({
          attemptId,
          testId: test.id,
          testTitle: test.title,
          studentName: student.name,
          mode: selectedMode,
          isOfficial,
          score: `${totalScore}/${maxPossibleScore} (${percentage}%)`,
          completedAt: completedAt.toISOString(),
          seedBatchId
        });
      }
    }
  }

  console.log(`\n🎉 HOÀN THÀNH SEED DỮ LIỆU!`);
  console.log(`📊 Tổng số lượt thi (attempts) đã tạo: ${totalAttemptsCreated}`);
  console.log(`📊 Tổng số kết quả (results) đã tạo: ${totalResultsCreated}`);
  console.log(`🏷️ Toàn bộ dữ liệu được gắn cờ isSeedData: true và seedBatchId: "${seedBatchId}"`);

  console.log('\n--- BƯỚC 4: JSON VÀI ATTEMPT MẪU ---');
  console.log(JSON.stringify(sampleResultsForReport, null, 2));

  await client.close();
  return {
    seedBatchId,
    totalUsers: dummyUsers.length,
    totalAttemptsCreated,
    totalResultsCreated,
    sampleResults: sampleResultsForReport
  };
}

if (require.main === module) {
  runSeed().catch(console.error);
}
