import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(req: NextRequest) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'Authentication service is not configured' },
        { status: 503 }
      );
    }
    // In non-production local development without secret configured, pass through
    return NextResponse.next();
  }

  const { pathname } = req.nextUrl;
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
      url.pathname = '/';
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
  matcher: ['/admin/:path*', '/educator/:path*'],
};
