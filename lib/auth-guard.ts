import { NextResponse } from 'next/server';
import { getServerSession, Session } from 'next-auth';
import { authOptions } from '@/lib/auth';

export type AuthenticatedUser = NonNullable<Session['user']> & {
  id?: string;
  role?: string;
};

export type AuthResult =
  | { user: AuthenticatedUser }
  | { error: NextResponse };

export async function requireAuth(allowedRoles: string[] = []): Promise<AuthResult> {
  const session = await getServerSession(authOptions);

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
