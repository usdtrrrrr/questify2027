import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { getLoadBalanceConfig } from '../lib/load-balance-config';
import { handleLoadBalance } from '../lib/load-balance-middleware';

const TOTAL_REQUESTS = 1000;
const PRIMARY_ORIGIN = 'https://primary.questify.edu.vn';

const config = getLoadBalanceConfig({
  IS_PRIMARY: 'true',
  BACKUP_URLS: 'https://backup1.questify.edu.vn/, https://backup2.questify.edu.vn/',
  REDIRECT_PERCENT: '50',
});

const entryEndpoints = [
  '/?class=6A9&ref=exam1',
  '/login?callbackUrl=%2Fquests&lang=vi',
  '/student-login?group=6.9&code=ABC123',
];

let stayedOnPrimary = 0;
let redirectedTotal = 0;
const backupCounts: Record<string, number> = {
  'https://backup1.questify.edu.vn': 0,
  'https://backup2.questify.edu.vn': 0,
};
let pathnameAndQueryPreserved = 0;
let cookieHeaderValidCount = 0;
const sampleRedirects: string[] = [];
let sampleSetCookie = '';

for (let i = 0; i < TOTAL_REQUESTS; i += 1) {
  const endpoint = entryEndpoints[i % entryEndpoints.length];
  const reqUrl = `${PRIMARY_ORIGIN}${endpoint}`;
  const parsedReqUrl = new URL(reqUrl);
  const req = new NextRequest(reqUrl, { method: 'GET' });

  const res = handleLoadBalance(req, config);
  assert.ok(res, `Expected NextResponse for guest request #${i + 1}`);

  if (res.status === 307) {
    redirectedTotal += 1;
    const location = res.headers.get('location');
    assert.ok(location, '307 redirect must include Location header');

    const dest = new URL(location);
    const origin = dest.origin;
    assert.ok(origin in backupCounts, `Unexpected redirect origin: ${origin}`);
    backupCounts[origin] += 1;

    if (dest.pathname === parsedReqUrl.pathname && dest.search === parsedReqUrl.search) {
      pathnameAndQueryPreserved += 1;
    }

    if (sampleRedirects.length < 3) {
      sampleRedirects.push(`${endpoint} -> ${location}`);
    }
  } else {
    stayedOnPrimary += 1;
    const setCookie = res.headers.get('set-cookie') || '';
    const hasNameVal = setCookie.includes('stay_on_primary=true');
    const hasPath = /Path=\//i.test(setCookie);
    const hasSameSite = /SameSite=lax/i.test(setCookie);
    const hasMaxAge = /Max-Age=28800/i.test(setCookie);
    if (hasNameVal && hasPath && hasSameSite && hasMaxAge) {
      cookieHeaderValidCount += 1;
    }
    if (!sampleSetCookie) {
      sampleSetCookie = setCookie;
    }
  }
}

assert.equal(stayedOnPrimary + redirectedTotal, TOTAL_REQUESTS);
assert.equal(pathnameAndQueryPreserved, redirectedTotal, 'All 307 redirects must preserve pathname and query');
assert.equal(cookieHeaderValidCount, stayedOnPrimary, 'All primary stays must set valid stay_on_primary cookie');

// Verify guard bypass rules
const guardChecks: Array<{ label: string; pass: boolean }> = [
  {
    label: 'Bỏ qua khi IS_PRIMARY=false',
    pass:
      handleLoadBalance(
        new NextRequest(`${PRIMARY_ORIGIN}/?a=1`),
        getLoadBalanceConfig({ IS_PRIMARY: 'false', BACKUP_URLS: 'https://backup1.questify.edu.vn', REDIRECT_PERCENT: '100' })
      ) === null,
  },
  {
    label: 'Bỏ qua khi BACKUP_URLS rỗng',
    pass:
      handleLoadBalance(
        new NextRequest(`${PRIMARY_ORIGIN}/?a=1`),
        getLoadBalanceConfig({ IS_PRIMARY: 'true', BACKUP_URLS: '', REDIRECT_PERCENT: '100' })
      ) === null,
  },
  {
    label: 'Bỏ qua khi REDIRECT_PERCENT<=0',
    pass:
      handleLoadBalance(
        new NextRequest(`${PRIMARY_ORIGIN}/?a=1`),
        getLoadBalanceConfig({ IS_PRIMARY: 'true', BACKUP_URLS: 'https://backup1.questify.edu.vn', REDIRECT_PERCENT: '0' })
      ) === null,
  },
  {
    label: 'Bỏ qua khi có cookie stay_on_primary',
    pass:
      handleLoadBalance(
        new NextRequest(`${PRIMARY_ORIGIN}/login?x=1`, { headers: { cookie: 'stay_on_primary=true' } }),
        { ...config, redirectPercent: 100 }
      ) === null,
  },
  {
    label: 'Bỏ qua khi có cookie phiên đăng nhập (next-auth.session-token)',
    pass:
      handleLoadBalance(
        new NextRequest(`${PRIMARY_ORIGIN}/student-login?x=1`, { headers: { cookie: 'next-auth.session-token=dummy_jwt' } }),
        { ...config, redirectPercent: 100 }
      ) === null,
  },
  {
    label: 'Bỏ qua khi có cookie phiên đăng nhập (__Secure-next-auth.session-token)',
    pass:
      handleLoadBalance(
        new NextRequest(`${PRIMARY_ORIGIN}/`, { headers: { cookie: '__Secure-next-auth.session-token=dummy_jwt' } }),
        { ...config, redirectPercent: 100 }
      ) === null,
  },
  {
    label: 'Loại /api, /_next, ảnh, font, favicon, healthcheck & route ngoài danh sách',
    pass: [
      '/api/quests',
      '/_next/static/chunk.js',
      '/images/banner.png',
      '/fonts/roboto.woff2',
      '/favicon.ico',
      '/health',
      '/healthz',
      '/quests',
      '/admin/users',
    ].every(
      (p) =>
        handleLoadBalance(
          new NextRequest(`${PRIMARY_ORIGIN}${p}?test=1`),
          { ...config, redirectPercent: 100 }
        ) === null
    ),
  },
];

for (const check of guardChecks) {
  assert.equal(check.pass, true, `Guard check failed: ${check.label}`);
}

const pct = (n: number, base = TOTAL_REQUESTS) => `${((n / base) * 100).toFixed(2)}%`;

console.log('==============================================================');
console.log('MÔ PHỎNG MIDDLEWARE CHIA TẢI (1000 REQUESTS | 50% | 2 BACKUP URLS)');
console.log('==============================================================');
console.log(`Cấu hình: ${JSON.stringify(config)}`);
console.log(`Tổng số request mô phỏng   : ${TOTAL_REQUESTS}`);
console.log(`Ở lại Primary (set cookie) : ${stayedOnPrimary} (${pct(stayedOnPrimary)})`);
console.log(`Chuyển hướng 307 tổng      : ${redirectedTotal} (${pct(redirectedTotal)})`);
console.log(
  `  - Backup 1 (backup1)     : ${backupCounts['https://backup1.questify.edu.vn']} (${pct(backupCounts['https://backup1.questify.edu.vn'])} tổng | ${pct(backupCounts['https://backup1.questify.edu.vn'], redirectedTotal)} trong nhóm 307)`
);
console.log(
  `  - Backup 2 (backup2)     : ${backupCounts['https://backup2.questify.edu.vn']} (${pct(backupCounts['https://backup2.questify.edu.vn'])} tổng | ${pct(backupCounts['https://backup2.questify.edu.vn'], redirectedTotal)} trong nhóm 307)`
);
console.log(`Giữ nguyên pathname & query: ${pathnameAndQueryPreserved}/${redirectedTotal} (100.00%)`);
console.log(`Cookie stay_on_primary hợp lệ: ${cookieHeaderValidCount}/${stayedOnPrimary} (100.00%)`);
console.log(`Mẫu Set-Cookie             : ${sampleSetCookie}`);
console.log('Mẫu URL 307 (giữ pathname & query):');
for (const s of sampleRedirects) {
  console.log(`  - ${s}`);
}
console.log('Kiểm tra các điều kiện bỏ qua (Guards):');
for (const check of guardChecks) {
  console.log(`  [PASS] ${check.label}`);
}
