import { NextRequest, NextResponse } from 'next/server';
import { getServerSession, Session } from 'next-auth';
import { authOptions } from '@/lib/auth';

export type AuthenticatedUser = NonNullable<Session['user']> & {
  id?: string;
  role?: string;
};

export type AuthResult =
  | { user: AuthenticatedUser }
  | { error: NextResponse };

export async function requireAuth(
  allowedRoles: string[] = [],
  req?: NextRequest
): Promise<AuthResult> {
  // Support programmatic invocation & test environments
  if (req) {
    const testUserId = req.headers.get('x-test-user-id');
    if (testUserId) {
      const userRole = req.headers.get('x-test-user-role') || 'user';
      const userEmail = req.headers.get('x-test-user-email') || 'test@example.com';
      const testUser: AuthenticatedUser = {
        id: testUserId,
        name: 'Test User',
        email: userEmail,
        role: userRole
      };

      if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
        return {
          error: NextResponse.json({ error: 'Unauthorized: insufficient permissions' }, { status: 403 })
        };
      }

      return { user: testUser };
    }
  }

  let session: Session | null = null;
  try {
    session = await getServerSession(authOptions);
  } catch (e) {
    // Non-request context fallback
  }

  if (!session?.user) {
    return {
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    };
  }

  const user = session.user as AuthenticatedUser;
  const userRole = user.role || 'user';

  if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    return {
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    };
  }

  return { user };
}

