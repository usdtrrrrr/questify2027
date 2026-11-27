import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { handleLoadBalance } from '@/lib/load-balance-middleware';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Load balancing on eligible UI entry pages (/, /login, /student-login)
  const loadBalanceResponse = handleLoadBalance(req);
  if (loadBalanceResponse) {
    return loadBalanceResponse;
  }

  // 2. Existing protected route checks (/admin/* and /educator/*)
  const isProtectedRoute = pathname.startsWith('/admin') || pathname.startsWith('/educator');
  if (!isProtectedRoute) {
    return NextResponse.next();
  }

  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    // If secret is not set in development or edge runtime, pass through
    return NextResponse.next();
  }

  const isSecureEnv = Boolean(
    process.env.APP_URL?.startsWith('https:') ||
    process.env.NEXTAUTH_URL?.startsWith('https:') ||
    req.headers.get('x-forwarded-proto') === 'https'
  );

  // Attempt token extraction from explicitly named cookie, secure cookie, and standard fallback
  let token = await getToken({ req, secret, cookieName: 'next-auth.session-token' });
  if (!token) {
    token = await getToken({ req, secret, cookieName: '__Secure-next-auth.session-token' });
  }
  if (!token) {
    token = await getToken({ req, secret, secureCookie: isSecureEnv });
  }
  if (!token) {
    token = await getToken({ req, secret, secureCookie: !isSecureEnv });
  }

  // Unauthenticated users trying to access protected routes
  if (!token) {
    const url = req.nextUrl.clone();
    url.pathname = '/signin';
    url.searchParams.set('callbackUrl', req.url);
    return NextResponse.redirect(url);
  }

  const role = token.role as string | undefined;

  // Admin route protection
  if (pathname.startsWith('/admin')) {
    if (role !== 'admin') {
      const url = req.nextUrl.clone();
      url.pathname = '/'; // redirect to home if not authorized
      return NextResponse.redirect(url);
    }
  }

  // Educator route protection
  if (pathname.startsWith('/educator')) {
    if (role !== 'educator' && role !== 'admin') {
      const url = req.nextUrl.clone();
      url.pathname = '/';
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next|favicon\\.ico|health|healthz|healthcheck|readyz|livez|.*\\.(?:png|jpg|jpeg|gif|webp|svg|avif|ico|bmp|woff|woff2|ttf|otf|eot)$).*)',
  ],
};
