import { repository } from '../lib/repository';
import { gradeAnswers } from '../lib/grading';
import { computeAnswerHashClient } from '../lib/answer-hash';
import { stripAnswerKey } from '../lib/types';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

async function verify() {
  assertSafeScriptDatabase(resolveScriptDbName());
  console.log('--- 1. Testing repository.getTestById ---');
  const test = await repository.getTestById('test_qa_all_types');
  if (!test) {
    throw new Error('Test test_qa_all_types not found by getTestById!');
  }
  console.log('Found test:', {
    id: test.id,
    title: test.title,
    allowedModes: test.allowedModes,
    isPublic: test.isPublic,
    visibility: test.visibility,
    questionCount: test.questionCount
  });

  console.log('--- 2. Testing repository.getQuestionsByLevel ---');
  const questions = await repository.getQuestionsByLevel('test_qa_all_types');
  console.log(`Retrieved ${questions.length} questions.`);
  if (questions.length !== 6) {
    throw new Error(`Expected 6 questions, got ${questions.length}`);
  }

  const types = questions.map(q => q.question_type);
  console.log('Question types in order:', types);

  console.log('--- 3. Testing stripAnswerKey for client delivery ---');
  const sanitized = questions.map(q => stripAnswerKey(q as any));
  sanitized.forEach(sq => {
    console.log(`Q ${sq.id} (${sq.question_type}): has hash = ${Boolean(sq.correctAnswerHash)} (${sq.correctAnswerHash})`);
    if ((sq as any).correct_answer || (sq as any).correctAnswer) {
      throw new Error(`Question ${sq.id} leaked correct_answer after stripAnswerKey!`);
    }
  });

  console.log('--- 4. Testing Client-side Hash Check Simulation ---');
  // Expected correct submissions from client
  const correctSubmissions: Record<string, any> = {
    QA0101: ['HTTPS'],
    QA0102: ['CSS', 'HTML', 'JavaScript'],
    QA0103: {
      'RAM là bộ nhớ tạm thời sẽ mất dữ liệu khi tắt nguồn máy tính': 'True',
      'Địa chỉ IPv4 gồm 128 bit được chia thành 8 nhóm': 'False',
      'CPU đảm nhận vai trò thực thi các chỉ lệnh của chương trình': 'True',
      'Ổ cứng SSD có tốc độ truy xuất dữ liệu chậm hơn ổ HDD truyền thống': 'False'
    },
    QA0104: [
      'DHCP|Tự động cấp phát địa chỉ IP cho thiết bị mạng',
      'DNS|Phân giải tên miền thành địa chỉ IP mạng',
      'FTP|Giao thức truyền tải tập tin giữa client và server'
    ],
    QA0105: [
      'Bước 1: Thu thập và phân tích yêu cầu',
      'Bước 2: Thiết kế kiến trúc và giao diện',
      'Bước 3: Lập trình mã nguồn và kiểm thử',
      'Bước 4: Triển khai hệ thống và bảo trì'
    ],
    QA0106: ['zone_qa_address_bar']
  };

  for (const sq of sanitized) {
    const subAns = correctSubmissions[sq.id];
    const clientHash = await computeAnswerHashClient(sq.question_type, subAns);
    const matched = clientHash === sq.correctAnswerHash;
    console.log(`Q ${sq.id} (${sq.question_type}): hash matched = ${matched} (client: ${clientHash}, expected: ${sq.correctAnswerHash})`);
    if (!matched) {
      throw new Error(`Hash mismatch for ${sq.id}!`);
    }
  }

  console.log('--- 5. Testing Server-side Grading (gradeAnswers) ---');
  const gradeRes = await gradeAnswers('test_qa_all_types', correctSubmissions);
  console.log('Grade result:', {
    totalScore: gradeRes.totalScore,
    maxPossibleScore: gradeRes.maxPossibleScore,
    allCorrect: gradeRes.questionResults.every(r => r.correct)
  });

  if (gradeRes.totalScore !== 60 || !gradeRes.questionResults.every(r => r.correct)) {
    throw new Error('Grade evaluation failed for 100% correct answers!');
  }

  console.log('--- 6. Testing listLevels for Quests list ---');
  const levels = await repository.listLevels();
  const qaLevel = levels.find(l => l.id === 'test_qa_all_types');
  console.log('Found in listLevels:', {
    id: qaLevel?.id,
    name: qaLevel?.name,
    questionCount: qaLevel?.questionCount,
    allowedModes: qaLevel?.allowedModes,
    isPublic: qaLevel?.isPublic
  });

  if (!qaLevel) {
    throw new Error('Test not found in listLevels!');
  }

  console.log('All verifications PASSED perfectly!');
  process.exit(0);
}

verify().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});
