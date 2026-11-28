import { NextRequest, NextResponse } from 'next/server';
import { getServerSession, Session } from 'next-auth';
import { authOptions } from '@/lib/auth';

export type AuthenticatedUser = NonNullable<Session['user']> & {
  id?: string;
  role?: string;
  username?: string;
  gradeLevel?: string;
  schoolName?: string;
  groups?: string[];
  status?: string;
};

export type AuthResult =
  | { user: AuthenticatedUser }
  | { error: NextResponse };

/**
 * Validates development/test authentication headers only under strict conditions:
 * 1. NODE_ENV !== 'production'
 * 2. ENABLE_TEST_AUTH === 'true'
 * 3. TEST_AUTH_SECRET is configured
 * 4. Secret header 'x-dev-auth-secret' strictly matches TEST_AUTH_SECRET
 */
function getDevAuthUserIfAllowed(req?: NextRequest): AuthenticatedUser | null {
  if (!req) return null;

  // Never allow in production environment
  if (process.env.NODE_ENV === 'production') return null;

  // Must have explicit test auth switch enabled
  if (process.env.ENABLE_TEST_AUTH !== 'true') return null;

  // Secret must be configured and non-empty
  const configuredSecret = process.env.TEST_AUTH_SECRET;
  if (!configuredSecret || configuredSecret.trim() === '') return null;

  // Header secret must strictly match
  const providedSecret = req.headers.get('x-dev-auth-secret');
  if (!providedSecret || providedSecret !== configuredSecret) return null;

  // Dev credentials provided via headers
  const devUserId = req.headers.get('x-dev-user-id');
  if (!devUserId) return null;

  const devUserRole = req.headers.get('x-dev-user-role') || 'user';
  const devUserEmail = req.headers.get('x-dev-user-email') || 'test@example.com';
  const devUsername = req.headers.get('x-dev-username') || undefined;

  return {
    id: devUserId,
    name: 'Test User',
    email: devUserEmail,
    role: devUserRole,
    username: devUsername
  };
}

/**
 * Resolves the authenticated user from real session or strictly authorized dev headers.
 * Returns null if unauthenticated (no error thrown).
 */
export async function resolveAuthUser(req?: NextRequest): Promise<AuthenticatedUser | null> {
  const devUser = getDevAuthUserIfAllowed(req);
  if (devUser) {
    return devUser;
  }

  let session: Session | null = null;
  try {
    session = await getServerSession(authOptions);
  } catch (e) {
    // Fallback when outside request context
  }

  if (!session?.user) {
    return null;
  }

  const user: AuthenticatedUser = { ...(session.user as AuthenticatedUser) };
  let userRole = user.role || 'user';

  if (user.email || user.id || user.username) {
    try {
      const { userRepo } = await import('@/lib/repository/user-repository');
      let dbUser: any = null;
      if (user.email) {
        dbUser = await userRepo.findByEmail(user.email);
      }
      if (!dbUser && user.id) {
        dbUser = await userRepo.getUserById(user.id);
      }
      if (!dbUser && user.username) {
        dbUser = await userRepo.findByUsername(user.username);
      }
      if (dbUser) {
        userRole = dbUser.role || userRole;
        user.role = userRole;
        if (dbUser._id) user.id = dbUser._id.toString();
        if (dbUser.email && !user.email) user.email = dbUser.email;
        if (dbUser.username) user.username = dbUser.username;
        if (dbUser.gradeLevel) user.gradeLevel = dbUser.gradeLevel;
        if (dbUser.schoolName) user.schoolName = dbUser.schoolName;
        if (dbUser.status) user.status = dbUser.status;
      }
    } catch (err) {
      console.error('Failed to query user from DB in auth-guard:', err);
    }
  }

  return user;
}

/**
 * Flexible getRequestAuth helper supporting either:
 * - getRequestAuth(['admin'], req)
 * - getRequestAuth(req, ['admin'])
 * - getRequestAuth(['admin'])
 * - getRequestAuth(req)
 * - getRequestAuth()
 */
export async function getRequestAuth(
  arg1?: string[] | NextRequest,
  arg2?: string[] | NextRequest
): Promise<AuthResult> {
  let allowedRoles: string[] = [];
  let req: NextRequest | undefined = undefined;

  if (Array.isArray(arg1)) {
    allowedRoles = arg1;
    if (arg2 && typeof (arg2 as any).headers?.get === 'function') {
      req = arg2 as NextRequest;
    }
  } else if (arg1 && typeof (arg1 as any).headers?.get === 'function') {
    req = arg1;
    if (Array.isArray(arg2)) {
      allowedRoles = arg2;
    }
  }

  const user = await resolveAuthUser(req);

  if (!user) {
    return {
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    };
  }

  if (user.status && user.status !== 'active') {
    return {
      error: NextResponse.json({ error: 'Account suspended or inactive' }, { status: 403 })
    };
  }

  const userRole = user.role || 'user';
  if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    return {
      error: NextResponse.json({ error: 'Unauthorized: insufficient permissions' }, { status: 403 })
    };
  }

  return { user };
}

/**
 * Optional authentication helper for public/guest endpoints.
 * Returns the AuthenticatedUser if logged in, or null if guest.
 */
export async function getOptionalAuth(req?: NextRequest): Promise<AuthenticatedUser | null> {
  const user = await resolveAuthUser(req);
  if (!user || (user.status && user.status !== 'active')) {
    return null;
  }
  return user;
}

// Backward compatibility alias for requireAuth
export const requireAuth = getRequestAuth;
