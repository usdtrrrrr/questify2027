import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getLoadBalanceConfig, type LoadBalanceConfig } from '@/lib/load-balance-config';

export const STAY_ON_PRIMARY_COOKIE = 'stay_on_primary';
export const STAY_ON_PRIMARY_MAX_AGE = 28800; // 8 hours

export const LOAD_BALANCE_PATHS = new Set(['/', '/login', '/student-login']);

const EXCLUDED_PREFIXES = ['/api', '/_next'];
const HEALTHCHECK_PATHS = new Set(['/health', '/healthz', '/healthcheck', '/readyz', '/livez']);
const STATIC_ASSET_REGEX = /\.(?:png|jpe?g|gif|webp|svg|avif|ico|bmp|woff2?|ttf|otf|eot)$/i;

const SESSION_COOKIE_BASES = [
  'next-auth.session-token',
  '__Secure-next-auth.session-token',
  '__Host-next-auth.session-token',
  'authjs.session-token',
  '__Secure-authjs.session-token',
  '__Host-authjs.session-token',
];

function normalizePathname(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

export function isExcludedLoadBalancePath(pathname: string): boolean {
  const normalized = normalizePathname(pathname);

  for (const prefix of EXCLUDED_PREFIXES) {
    if (normalized === prefix || normalized.startsWith(`${prefix}/`)) {
      return true;
    }
  }

  if (normalized === '/favicon.ico') {
    return true;
  }

  if (HEALTHCHECK_PATHS.has(normalized)) {
    return true;
  }

  if (STATIC_ASSET_REGEX.test(normalized)) {
    return true;
  }

  return false;
}

export function isLoadBalanceEntryPath(pathname: string): boolean {
  return LOAD_BALANCE_PATHS.has(normalizePathname(pathname));
}

export function hasSessionCookie(req: NextRequest): boolean {
  const cookies = req.cookies.getAll();
  return cookies.some(({ name, value }) => {
    if (!value) return false;
    return SESSION_COOKIE_BASES.some(
      (base) => name === base || name.startsWith(`${base}.`)
    );
  });
}

/**
 * Evaluates load balancing rules for incoming UI requests.
 * Returns a NextResponse (307 redirect or NextResponse.next with stay_on_primary cookie),
 * or null if load balancing should be bypassed.
 */
export function handleLoadBalance(
  req: NextRequest,
  configOverride?: LoadBalanceConfig,
  rng: () => number = Math.random
): NextResponse | null {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return null;
  }

  const { pathname, search } = req.nextUrl;

  if (isExcludedLoadBalancePath(pathname)) {
    return null;
  }

  if (!isLoadBalanceEntryPath(pathname)) {
    return null;
  }

  const config = configOverride ?? getLoadBalanceConfig();

  if (!config.isPrimary || config.backupUrls.length === 0 || config.redirectPercent <= 0) {
    return null;
  }

  if (req.cookies.has(STAY_ON_PRIMARY_COOKIE) || hasSessionCookie(req)) {
    return null;
  }

  const roll = rng() * 100;
  if (roll < config.redirectPercent) {
    const idx = Math.floor(rng() * config.backupUrls.length) % config.backupUrls.length;
    const targetBase = config.backupUrls[idx];
    const targetUrl = new URL(`${targetBase}${pathname}${search}`);
    return NextResponse.redirect(targetUrl, 307);
  }

  const response = NextResponse.next();
  response.cookies.set(STAY_ON_PRIMARY_COOKIE, 'true', {
    path: '/',
    sameSite: 'lax',
    maxAge: STAY_ON_PRIMARY_MAX_AGE,
  });
  return response;
}
