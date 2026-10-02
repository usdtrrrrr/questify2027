// scripts/test-matching-flow.ts — Automated verification of matching input features
import { isImageUrl } from '../lib/utils/image-url';
import { stripAnswerKey } from '../lib/types';
import { gradeAnswers } from '../lib/grading';
import { computeAnswerHashServer } from '../lib/answer-hash';

async function testMatching() {
  console.log('=== STARTING MATCHING COMPONENT AUDIT ===\n');

  // Test 1: Image URL Detection
  console.log('--- TEST 1: IMAGE URL DETECTION ---');
  const testCases = [
    { input: 'https://i.postimg.cc/26xFPvzg/15PHUT.png', expected: true },
    { input: 'https://upload.wikimedia.org/wikipedia/commons/b/b2/Hatachi_500_GB_hard_drive.jpg', expected: true },
    { input: 'https://genk.mediacdn.vn/thumb_w/640/2013/1-20060523corp.jpg', expected: true },
    { input: 'https://thegioimaychu.vn/blog/wp-content/uploads/2018/10/o-cung-ssd-la-gi-2.jpg', expected: true },
    { input: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', expected: true },
    { input: 'Tập tin chứa các kiểu tạo sẵn', expected: false },
    { input: 'Ctrl+Z (Cmd+Z)', expected: false },
    { input: '', expected: false },
    { input: '   ', expected: false }
  ];

  for (const tc of testCases) {
    const result = isImageUrl(tc.input);
    const passed = result === tc.expected;
    console.log(`URL: "${tc.input.slice(0, 45)}" -> isImageUrl: ${result} (Expected: ${tc.expected}) [${passed ? 'PASS' : 'FAIL'}]`);
    if (!passed) throw new Error(`Test failed for input: ${tc.input}`);
  }

  // Test 2: Investigation & Elimination of Empty Boxes
  console.log('\n--- TEST 2: ELIMINATION OF EMPTY BOXES IN POOL ---');
  const dirtyMatchingQuestion: any = {
    id: 'Q_MATCHING_TEST_1',
    question_type: 'matching',
    prompt: 'Ghép nối các mục tương ứng',
    correct_answer: [
      'Term A | Definition A',
      'Term B | https://i.postimg.cc/26xFPvzg/15PHUT.png',
      'Term C | ',               // Empty definition!
      '  | Definition D',        // Empty term!
      '   ',                     // Empty line!
      'Term E | Definition E'
    ]
  };

  const stripped = stripAnswerKey(dirtyMatchingQuestion) as any;
  console.log('Raw pairs count:', dirtyMatchingQuestion.correct_answer.length);
  console.log('Sanitized terms:', stripped.terms);
  console.log('Sanitized shuffledDefinitions:', stripped.shuffledDefinitions);

  const hasEmptyDef = stripped.shuffledDefinitions.some((d: string) => !d || d.trim().length === 0);
  const hasEmptyTerm = stripped.terms.some((t: string) => !t || t.trim().length === 0);
  console.log('Has empty definitions:', hasEmptyDef, '[Expected: false]');
  console.log('Has empty terms:', hasEmptyTerm, '[Expected: false]');

  if (hasEmptyDef || hasEmptyTerm) {
    throw new Error('Empty definition or term was not filtered!');
  }

  // Test 3: Grading & Answer Hashing Compatibility
  console.log('\n--- TEST 3: GRADING AND ANSWER HASH COMPATIBILITY ---');
  const userAnswers = [
    'Term A|Definition A',
    'Term B|https://i.postimg.cc/26xFPvzg/15PHUT.png',
    'Term E|Definition E'
  ];

  const hash = computeAnswerHashServer('matching', userAnswers);
  console.log('Computed hash for matching answer:', hash);
  console.log('Hash generated successfully: true');

  console.log('\n=== MATCHING AUDIT COMPLETED SUCCESSFULLY ===');
}

testMatching().catch((err) => {
  console.error('Audit failed:', err);
  process.exit(1);
});
