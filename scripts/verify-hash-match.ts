// scripts/verify-hash-match.ts — Verify client Web Crypto and server Node crypto produce identical hex hashes
import { computeAnswerHashServer, computeAnswerHashClient, normalizeAnswerForHash } from '../lib/answer-hash';

async function main() {
  console.log('=== TEST: Comparing Client Web Crypto vs Server Node Crypto Hashes ===\n');

  const testCases = [
    {
      name: 'Single Choice (array)',
      type: 'single_choice',
      answer: ['Option A']
    },
    {
      name: 'Single Choice (string)',
      type: 'single_choice',
      answer: 'Option A'
    },
    {
      name: 'Multiple Choice (order 1)',
      type: 'multiple_choice',
      answer: ['Apple', 'Banana', 'Cherry']
    },
    {
      name: 'Multiple Choice (order 2 - reversed)',
      type: 'multiple_choice',
      answer: ['Cherry', 'Banana', 'Apple']
    },
    {
      name: 'Matching Pairs (order-independent)',
      type: 'matching',
      answer: ['RAM|Bộ nhớ tạm', 'CPU|Bộ xử lý trung tâm']
    },
    {
      name: 'Ordering (order-dependent)',
      type: 'ordering',
      answer: ['Khởi động', 'Nạp BIOS', 'Vào hệ điều hành']
    },
    {
      name: 'SVG Coloring (pathColors object)',
      type: 'svg_coloring',
      answer: {
        pathColors: {
          'target-head': '#6366F1',
          'target-body': '#6366F1'
        }
      }
    }
  ];

  let allPassed = true;

  for (const tc of testCases) {
    const serverHash = computeAnswerHashServer(tc.type, tc.answer);
    const clientHash = await computeAnswerHashClient(tc.type, tc.answer);
    const matched = serverHash === clientHash;

    if (!matched) allPassed = false;

    console.log(`[${matched ? 'PASS' : 'FAIL'}] ${tc.name}`);
    console.log(`  Normalized: "${normalizeAnswerForHash(tc.type, tc.answer)}"`);
    console.log(`  Server Hash: ${serverHash}`);
    console.log(`  Client Hash: ${clientHash}\n`);
  }

  if (allPassed) {
    console.log('>>> ALL HASH TEST CASES PASSED IDENTICALLY! <<<');
  } else {
    console.error('>>> SOME TEST CASES FAILED! <<<');
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
