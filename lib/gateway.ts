export const GATEWAY_STORAGE_KEY = 'questify_gateway_server';
export const GATEWAY_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
export const HEALTH_CHECK_TIMEOUT_MS = 2000; // 2 seconds

export interface CachedServerSelection {
  url: string;
  selectedAt: number;
  expiresAt: number;
}

export type SelectionSource = 'forced' | 'cached' | 'random';

export interface CandidateOrderResult {
  ordered: string[];
  source: SelectionSource;
}

export interface SelectAliveServerOptions {
  forcedIndex?: number | null;
  cachedUrl?: string | null;
  randomIndex?: number;
  timeoutMs?: number;
  probeServer?: (serverUrl: string, timeoutMs: number) => Promise<boolean>;
}

export interface SelectAliveServerResult {
  server: string | null;
  source: SelectionSource;
  tried: string[];
  failed: string[];
}

/**
 * Parses NEXT_PUBLIC_SERVER_LIST:
 * - Comma-separated
 * - Trims whitespace and drops empty items
 * - Keeps only valid https:// URLs
 * - Strips trailing slashes and deduplicates while preserving order
 */
export function parseServerList(raw?: string | null): string[] {
  if (!raw) return [];

  const seen = new Set<string>();
  const servers: string[] = [];

  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:') continue;
      const normalizedPath = parsed.pathname.replace(/\/+$/, '');
      const normalized = `${parsed.origin}${normalizedPath}`;
      if (!seen.has(normalized)) {
        seen.add(normalized);
        servers.push(normalized);
      }
    } catch {
      // Ignore malformed URLs
    }
  }

  return servers;
}

/**
 * Parses 1-based ?s=<n> query parameter into a 0-based server index.
 * Returns null if missing, non-integer, or out of range.
 */
export function parseForcedServerIndex(
  sParam: string | null,
  serverCount: number
): number | null {
  if (!sParam || serverCount <= 0) return null;
  const trimmed = sParam.trim();
  if (!/^\d+$/.test(trimmed)) return null;

  const oneBased = Number.parseInt(trimmed, 10);
  if (oneBased < 1 || oneBased > serverCount) return null;
  return oneBased - 1;
}

/**
 * Uniformly picks an integer in [0, count - 1].
 * Uses rejection sampling over crypto.getRandomValues when available (unbiased),
 * or falls back to the supplied rng / Math.random.
 */
export function pickUniformIndex(
  count: number,
  rng?: () => number
): number {
  if (count <= 1) return 0;

  if (!rng && typeof globalThis.crypto?.getRandomValues === 'function') {
    const maxUint32 = 0xffffffff;
    const limit = maxUint32 - ((maxUint32 + 1) % count);
    const buf = new Uint32Array(1);
    let value = 0;
    do {
      globalThis.crypto.getRandomValues(buf);
      value = buf[0];
    } while (value > limit);
    return value % count;
  }

  const randomValue = (rng ?? Math.random)();
  return Math.min(count - 1, Math.floor(randomValue * count));
}

function getSafeLocalStorage(
  storage?: Partial<Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>>
): Partial<Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>> | undefined {
  if (storage) return storage;
  try {
    if (typeof window !== 'undefined') {
      return window.localStorage;
    }
  } catch {
    // Accessing window.localStorage itself throws SecurityError in restricted contexts
  }
  return undefined;
}

/**
 * Reads cached server selection from localStorage if still within 8-hour TTL
 * and still present in the active server list.
 */
export function getCachedServer(
  servers: string[],
  now: number = Date.now(),
  storage?: Pick<Storage, 'getItem' | 'removeItem'>
): string | null {
  if (servers.length === 0) return null;

  try {
    const store = getSafeLocalStorage(storage);
    if (!store?.getItem) return null;

    const raw = store.getItem(GATEWAY_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<CachedServerSelection>;
    if (
      typeof parsed?.url === 'string' &&
      typeof parsed?.expiresAt === 'number' &&
      parsed.expiresAt > now &&
      servers.includes(parsed.url)
    ) {
      return parsed.url;
    }

    store.removeItem?.(GATEWAY_STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

/**
 * Persists selected server in localStorage with an 8-hour TTL.
 */
export function saveCachedServer(
  url: string,
  now: number = Date.now(),
  storage?: Pick<Storage, 'setItem'>
): void {
  const payload: CachedServerSelection = {
    url,
    selectedAt: now,
    expiresAt: now + GATEWAY_TTL_MS,
  };

  try {
    const store = getSafeLocalStorage(storage);
    if (!store?.setItem) return;
    store.setItem(GATEWAY_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore restricted/private-mode storage errors
  }
}

/**
 * Builds the circular failover probe order starting from:
 * 1. forcedIndex (?s=N)
 * 2. cachedUrl (localStorage within 8h)
 * 3. uniform random server
 */
export function buildCandidateOrder(
  servers: string[],
  options: {
    forcedIndex?: number | null;
    cachedUrl?: string | null;
    randomIndex?: number;
  } = {}
): CandidateOrderResult {
  const count = servers.length;
  if (count === 0) {
    return { ordered: [], source: 'random' };
  }

  let startIndex: number;
  let source: SelectionSource;

  if (
    typeof options.forcedIndex === 'number' &&
    options.forcedIndex >= 0 &&
    options.forcedIndex < count
  ) {
    startIndex = options.forcedIndex;
    source = 'forced';
  } else if (options.cachedUrl && servers.includes(options.cachedUrl)) {
    startIndex = servers.indexOf(options.cachedUrl);
    source = 'cached';
  } else {
    startIndex =
      typeof options.randomIndex === 'number' &&
      options.randomIndex >= 0 &&
      options.randomIndex < count
        ? options.randomIndex
        : pickUniformIndex(count);
    source = 'random';
  }

  const ordered: string[] = [];
  for (let offset = 0; offset < count; offset++) {
    ordered.push(servers[(startIndex + offset) % count]);
  }

  return { ordered, source };
}

/**
 * Validates ?to= so only safe single-leading-slash relative paths are allowed.
 * Blocks //, /\, javascript:, full URLs, control chars, and /go (loop prevention).
 * Defaults to "/".
 */
export function sanitizeTargetPath(rawTo: string | null): string {
  if (!rawTo) return '/';
  const trimmed = rawTo.trim();
  if (
    !trimmed ||
    !/^\/(?!\/)/.test(trimmed) ||
    trimmed.includes('\\') ||
    /[\x00-\x1f\x7f]/.test(trimmed)
  ) {
    return '/';
  }

  try {
    const parsed = new URL(trimmed, 'https://gateway.local');
    if (parsed.origin !== 'https://gateway.local') {
      return '/';
    }
    if (
      !/^\/(?!\/)/.test(parsed.pathname) ||
      parsed.pathname === '/go' ||
      parsed.pathname.startsWith('/go/')
    ) {
      return '/';
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return '/';
  }
}

/**
 * Builds the final redirect URL on the chosen server:
 * - Destination path from ?to= (default "/")
 * - Preserves all other query parameters (excluding gateway control params "to" and "s")
 */
export function buildRedirectUrl(serverUrl: string, search: string): string {
  const incomingParams = new URLSearchParams(search);
  const safeTarget = sanitizeTargetPath(incomingParams.get('to'));

  const targetUrl = new URL(safeTarget, `${serverUrl}/`);
  const mergedParams = new URLSearchParams(targetUrl.search);

  for (const [key, value] of incomingParams.entries()) {
    if (key === 'to' || key === 's') continue;
    mergedParams.append(key, value);
  }

  const queryString = mergedParams.toString();
  const basePath = `${serverUrl}${targetUrl.pathname}`;
  return `${basePath}${queryString ? `?${queryString}` : ''}${targetUrl.hash}`;
}

/**
 * Probes server liveness via GET /api/health using CORS with a strict timeout (default 2s).
 * Only returns true when res.ok and status === 200; network errors, timeouts, or non-200 statuses (404, 502, etc.) return false.
 */
export async function checkServerAlive(
  serverUrl: string,
  timeoutMs: number = HEALTH_CHECK_TIMEOUT_MS,
  fetchImpl: typeof fetch = fetch
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const probeUrl = `${serverUrl}/api/health?_t=${Date.now()}`;
    const res = await fetchImpl(probeUrl, {
      method: 'GET',
      mode: 'cors',
      cache: 'no-store',
      signal: controller.signal,
    });
    return Boolean(res && res.ok && res.status === 200);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Selects the first alive server according to candidate priority and circular failover.
 */
export async function selectAliveServer(
  servers: string[],
  options: SelectAliveServerOptions = {}
): Promise<SelectAliveServerResult> {
  const { ordered, source } = buildCandidateOrder(servers, {
    forcedIndex: options.forcedIndex,
    cachedUrl: options.cachedUrl,
    randomIndex: options.randomIndex,
  });

  const timeoutMs = options.timeoutMs ?? HEALTH_CHECK_TIMEOUT_MS;
  const probe = options.probeServer ?? checkServerAlive;

  const tried: string[] = [];
  const failed: string[] = [];

  for (const candidate of ordered) {
    tried.push(candidate);
    const alive = await probe(candidate, timeoutMs);
    if (alive) {
      return { server: candidate, source, tried, failed };
    }
    failed.push(candidate);
  }

  return { server: null, source, tried, failed };
}
