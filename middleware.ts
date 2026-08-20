import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(req: NextRequest) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error('NEXTAUTH_SECRET is not set');
  const token = await getToken({ req, secret });
  const { pathname } = req.nextUrl;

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
  matcher: ['/admin/:path*', '/educator/:path*'],
};
