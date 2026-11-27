import assert from 'node:assert/strict';
import { getLoadBalanceConfig, type LoadBalanceConfig, type LoadBalanceEnv } from '../lib/load-balance-config';

interface TestCase {
  name: string;
  env: LoadBalanceEnv;
  expected: LoadBalanceConfig;
}

const testCases: TestCase[] = [
  {
    name: '1. Trống (Empty)',
    env: {
      IS_PRIMARY: '',
      BACKUP_URLS: '',
      REDIRECT_PERCENT: '',
    },
    expected: {
      isPrimary: false,
      backupUrls: [],
      redirectPercent: 0,
    },
  },
  {
    name: '2. Sai kiểu (Invalid types & non-https URLs)',
    env: {
      IS_PRIMARY: 'yes-invalid',
      BACKUP_URLS: 'http://insecure.example.com, ftp://files.example.com, not-a-url, https://',
      REDIRECT_PERCENT: 'abc50%',
    },
    expected: {
      isPrimary: false,
      backupUrls: [],
      redirectPercent: 0,
    },
  },
  {
    name: '3. Khoảng trắng (Whitespace, empty items & trailing slashes)',
    env: {
      IS_PRIMARY: '   TRUE   ',
      BACKUP_URLS: '  https://backup-1.example.com/ , ,   https://backup-2.example.com/// , http://skip.example.com ,   ',
      REDIRECT_PERCENT: '   40   ',
    },
    expected: {
      isPrimary: true,
      backupUrls: ['https://backup-1.example.com', 'https://backup-2.example.com'],
      redirectPercent: 40,
    },
  },
  {
    name: '4. Giá trị 150 (Clamped to 100)',
    env: {
      IS_PRIMARY: 'true',
      BACKUP_URLS: 'https://backup-a.example.com/',
      REDIRECT_PERCENT: '150',
    },
    expected: {
      isPrimary: true,
      backupUrls: ['https://backup-a.example.com'],
      redirectPercent: 100,
    },
  },
  {
    name: '5. Giá trị -5 (Clamped to 0)',
    env: {
      IS_PRIMARY: 'true',
      BACKUP_URLS: 'https://backup-a.example.com/',
      REDIRECT_PERCENT: '-5',
    },
    expected: {
      isPrimary: true,
      backupUrls: ['https://backup-a.example.com'],
      redirectPercent: 0,
    },
  },
  {
    name: '6. Hợp lệ (Valid config)',
    env: {
      IS_PRIMARY: 'true',
      BACKUP_URLS: 'https://backup1.questify.edu.vn/,https://backup2.questify.edu.vn/exam/',
      REDIRECT_PERCENT: '30',
    },
    expected: {
      isPrimary: true,
      backupUrls: ['https://backup1.questify.edu.vn', 'https://backup2.questify.edu.vn/exam'],
      redirectPercent: 30,
    },
  },
];

let passed = 0;

for (const tc of testCases) {
  const actual = getLoadBalanceConfig(tc.env);
  try {
    assert.deepEqual(actual, tc.expected);
    passed += 1;
    console.log(`[PASS] ${tc.name}`);
    console.log(`  Input : ${JSON.stringify(tc.env)}`);
    console.log(`  Output: ${JSON.stringify(actual)}`);
  } catch (error) {
    console.error(`[FAIL] ${tc.name}`);
    console.error(`  Input   : ${JSON.stringify(tc.env)}`);
    console.error(`  Expected: ${JSON.stringify(tc.expected)}`);
    console.error(`  Actual  : ${JSON.stringify(actual)}`);
    process.exitCode = 1;
  }
}

console.log(`\nSummary: ${passed}/${testCases.length} passed.`);
