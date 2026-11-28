import {
  GATEWAY_TTL_MS,
  buildCandidateOrder,
  buildRedirectUrl,
  checkServerAlive,
  getCachedServer,
  parseForcedServerIndex,
  parseServerList,
  saveCachedServer,
  selectAliveServer,
} from '../lib/gateway';

class MemoryStorage implements Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

async function main() {
  const rawEnv =
    ' https://s1.questify.edu.vn/ , , http://insecure.example.com , https://s2.questify.edu.vn , https://s3.questify.edu.vn/ , https://s4.questify.edu.vn , ';
  const servers = parseServerList(rawEnv);

  console.log('==============================================================');
  console.log('SIMULATION: /go GATEWAY (1000 RUNS + BEHAVIOR CHECKS)');
  console.log('==============================================================');

  // 1. Parse NEXT_PUBLIC_SERVER_LIST
  const parsePass =
    servers.length === 4 &&
    servers[0] === 'https://s1.questify.edu.vn' &&
    servers[1] === 'https://s2.questify.edu.vn' &&
    servers[2] === 'https://s3.questify.edu.vn' &&
    servers[3] === 'https://s4.questify.edu.vn';
  console.log(
    `[1. parseServerList] ${parsePass ? 'PASS' : 'FAIL'} | parsed (${servers.length}): ${JSON.stringify(servers)}`
  );

  // 2. 1000 uniform random selections
  const RUNS = 1000;
  const counts = new Map<string, number>(servers.map((s) => [s, 0]));

  for (let i = 0; i < RUNS; i++) {
    const { ordered, source } = buildCandidateOrder(servers);
    if (source !== 'random') {
      throw new Error(`Expected random source, got ${source}`);
    }
    const chosen = ordered[0];
    counts.set(chosen, (counts.get(chosen) || 0) + 1);
  }

  const expected = RUNS / servers.length;
  let chiSquared = 0;
  let maxDeviationPct = 0;

  console.log(`\n[2. Phân bố chọn ngẫu nhiên (${RUNS} lần trên ${servers.length} server, kỳ vọng ${expected}/server)]`);
  for (const [idx, server] of servers.entries()) {
    const count = counts.get(server) || 0;
    const pct = (count / RUNS) * 100;
    const devPct = Math.abs(count - expected) / expected * 100;
    maxDeviationPct = Math.max(maxDeviationPct, devPct);
    chiSquared += Math.pow(count - expected, 2) / expected;
    const bar = '#'.repeat(Math.round(pct));
    console.log(
      `  Server ${idx + 1} (${server}): ${String(count).padStart(3)} / ${RUNS} (${pct.toFixed(1)}%) ${bar}`
    );
  }
  // Chi-squared critical value for df=3 at p=0.001 is 16.27
  const uniformPass = chiSquared < 16.27;
  console.log(
    `  => Chi-squared (df=${servers.length - 1}) = ${chiSquared.toFixed(3)} (< 16.27) | Max deviation = ${maxDeviationPct.toFixed(2)}% | ${uniformPass ? 'PASS' : 'FAIL'}`
  );

  // 3. 8-hour localStorage stickiness
  const store = new MemoryStorage();
  const t0 = 1_700_000_000_000;
  saveCachedServer(servers[2], t0, store);
  const within8h = getCachedServer(servers, t0 + GATEWAY_TTL_MS - 1000, store);
  const after8h = getCachedServer(servers, t0 + GATEWAY_TTL_MS + 1000, store);
  const stickyPass = within8h === servers[2] && after8h === null;
  console.log(
    `\n[3. localStorage TTL 8 giờ] ${stickyPass ? 'PASS' : 'FAIL'} | +7h59m59s=${within8h} | +8h00m01s=${after8h}`
  );

  // 4. ?s=2 forces server #2 even if server #3 is cached
  saveCachedServer(servers[2], t0, store);
  const forcedIdx = parseForcedServerIndex('2', servers.length);
  const forcedOrder = buildCandidateOrder(servers, {
    forcedIndex: forcedIdx,
    cachedUrl: getCachedServer(servers, t0 + 1000, store),
  });
  const forcedPass =
    forcedOrder.source === 'forced' &&
    forcedOrder.ordered[0] === servers[1] &&
    forcedOrder.ordered[1] === servers[2];
  console.log(
    `[4. ?s=2 ép server số 2] ${forcedPass ? 'PASS' : 'FAIL'} | source=${forcedOrder.source} | order=${JSON.stringify(forcedOrder.ordered)}`
  );

  // 5. Health check failover (server 2 dead / timeout -> tries server 3)
  const deadServers = new Set<string>([servers[1]]);
  const failoverRes = await selectAliveServer(servers, {
    forcedIndex: 1, // start at s2
    timeoutMs: 200,
    probeServer: async (url) => !deadServers.has(url),
  });
  const failoverPass =
    failoverRes.server === servers[2] &&
    failoverRes.failed.length === 1 &&
    failoverRes.failed[0] === servers[1];
  console.log(
    `[5. Failover khi server chết] ${failoverPass ? 'PASS' : 'FAIL'} | tried=${JSON.stringify(failoverRes.tried)} | failed=${JSON.stringify(failoverRes.failed)} | chosen=${failoverRes.server}`
  );

  // 6. Real checkServerAlive timeout check (simulating hung fetch > 50ms)
  const startMs = Date.now();
  const hungAlive = await checkServerAlive(
    servers[0],
    50,
    ((_input: unknown, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
      })) as typeof fetch
  );
  const elapsedMs = Date.now() - startMs;
  const timeoutPass = hungAlive === false && elapsedMs >= 40 && elapsedMs < 500;
  console.log(
    `[6. Abort timeout /api/health] ${timeoutPass ? 'PASS' : 'FAIL'} | alive=${hungAlive} | elapsed=${elapsedMs}ms`
  );

  // 7. Redirect URL building (?to=, keep other query params, strip to & s, block open redirect)
  const urlDefault = buildRedirectUrl(servers[0], '');
  const urlWithParams = buildRedirectUrl(servers[1], '?to=/student-login&s=2&class=6.9&ref=qr');
  const urlMergedParams = buildRedirectUrl(servers[2], '?to=%2Fquests%3Fcat%3Dic3&utm=zalo&s=3');
  const urlBlockedOpenRedirect = buildRedirectUrl(servers[0], '?to=https://evil.com/phish&foo=1');
  const urlPass =
    urlDefault === 'https://s1.questify.edu.vn/' &&
    urlWithParams === 'https://s2.questify.edu.vn/student-login?class=6.9&ref=qr' &&
    urlMergedParams === 'https://s3.questify.edu.vn/quests?cat=ic3&utm=zalo' &&
    urlBlockedOpenRedirect === 'https://s1.questify.edu.vn/?foo=1';
  console.log(
    `[7. buildRedirectUrl (?to= + query)] ${urlPass ? 'PASS' : 'FAIL'}`
  );
  console.log(`    default      -> ${urlDefault}`);
  console.log(`    ?to+&class   -> ${urlWithParams}`);
  console.log(`    merged query -> ${urlMergedParams}`);
  console.log(`    open-redir   -> ${urlBlockedOpenRedirect}`);

  // 8. Empty server list -> [] (component redirects to "/")
  const emptyList = parseServerList(' ,  , ');
  const emptyPass = emptyList.length === 0;
  console.log(
    `[8. Danh sách rỗng -> về /] ${emptyPass ? 'PASS' : 'FAIL'} | parsed=${JSON.stringify(emptyList)}`
  );

  // 9. Extra Case 1: ?to= only accepts single leading "/" (blocks //, /\, javascript:, full URL, /go)
  const blockedTargets = [
    '//evil.com/phish',
    '/\\evil.com',
    'javascript:alert(1)',
    'https://evil.com/login',
    '/go',
    '/go/',
    '/go?s=2',
    '/go/nested',
  ];
  const blockedResults = blockedTargets.map((t) =>
    buildRedirectUrl(servers[0], `?to=${encodeURIComponent(t)}&ref=1`)
  );
  const blockAllPass = blockedResults.every(
    (url) => url === 'https://s1.questify.edu.vn/?ref=1'
  );
  const validSubpathUrl = buildRedirectUrl(servers[0], '?to=/quests/ic3&ref=1');
  const case9Pass =
    blockAllPass && validSubpathUrl === 'https://s1.questify.edu.vn/quests/ic3?ref=1';
  console.log(
    `[9. Ca thêm 1 - Chặn ?to= (//, /\\, javascript:, URL đầy đủ, /go)] ${case9Pass ? 'PASS' : 'FAIL'}`
  );
  for (let i = 0; i < blockedTargets.length; i++) {
    console.log(`    ${blockedTargets[i]} -> ${blockedResults[i]}`);
  }

  // 10. Extra Case 2: localStorage throws SecurityError / QuotaExceededError -> try/catch recovers
  const throwingStorage = {
    getItem() {
      throw new Error('SecurityError: localStorage disabled');
    },
    setItem() {
      throw new Error('QuotaExceededError: storage full');
    },
    removeItem() {
      throw new Error('SecurityError: localStorage disabled');
    },
  };
  let storageExceptionCaught = true;
  let fallbackCached: string | null = 'UNSET';
  try {
    fallbackCached = getCachedServer(servers, Date.now(), throwingStorage);
    saveCachedServer(servers[0], Date.now(), throwingStorage);
  } catch {
    storageExceptionCaught = false;
  }
  const failoverWithBrokenStorage = await selectAliveServer(servers, {
    cachedUrl: fallbackCached,
    randomIndex: 0,
    probeServer: async (url) => url === servers[1],
  });
  const case10Pass =
    storageExceptionCaught &&
    fallbackCached === null &&
    failoverWithBrokenStorage.server === servers[1];
  console.log(
    `[10. Ca thêm 2 - localStorage ném lỗi vẫn chạy bình thường] ${case10Pass ? 'PASS' : 'FAIL'} | cached=${fallbackCached} | chosen=${failoverWithBrokenStorage.server}`
  );

  // 11. /api/health status 502 & 404 handling (cors + res.ok + status === 200)
  let capturedMode: RequestMode | undefined;
  let capturedUrl = '';
  const statusMap = new Map<string, number>([
    [servers[0], 502],
    [servers[1], 404],
    [servers[2], 200],
    [servers[3], 200],
  ]);
  const mockStatusFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const urlStr = String(input);
    capturedMode = init?.mode;
    capturedUrl = urlStr;
    const matchedServer = servers.find((s) => urlStr.startsWith(`${s}/api/health`));
    const status = matchedServer ? (statusMap.get(matchedServer) ?? 500) : 500;
    return new Response(JSON.stringify({ ok: status === 200 }), { status });
  }) as typeof fetch;

  const alive502 = await checkServerAlive(servers[0], 2000, mockStatusFetch);
  const alive404 = await checkServerAlive(servers[1], 2000, mockStatusFetch);
  const alive200 = await checkServerAlive(servers[2], 2000, mockStatusFetch);
  const failover502Then404 = await selectAliveServer(servers, {
    forcedIndex: 0,
    timeoutMs: 2000,
    probeServer: (url, ms) => checkServerAlive(url, ms, mockStatusFetch),
  });

  const case11Pass =
    capturedMode === 'cors' &&
    capturedUrl.includes('/api/health') &&
    alive502 === false &&
    alive404 === false &&
    alive200 === true &&
    failover502Then404.server === servers[2] &&
    failover502Then404.failed.length === 2 &&
    failover502Then404.failed[0] === servers[0] &&
    failover502Then404.failed[1] === servers[1];
  console.log(
    `[11. /api/health mode=cors: 502 & 404 bị coi là chết, failover sang 200] ${case11Pass ? 'PASS' : 'FAIL'} | mode=${capturedMode} | 502=${alive502} | 404=${alive404} | 200=${alive200} | failed=${JSON.stringify(failover502Then404.failed)} | chosen=${failover502Then404.server}`
  );

  const allPass =
    parsePass &&
    uniformPass &&
    stickyPass &&
    forcedPass &&
    failoverPass &&
    timeoutPass &&
    urlPass &&
    emptyPass &&
    case9Pass &&
    case10Pass &&
    case11Pass;

  console.log('==============================================================');
  console.log(`SUMMARY: ${allPass ? 'ALL PASS' : 'FAILED'}`);
  console.log('==============================================================');
  if (!allPass) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
