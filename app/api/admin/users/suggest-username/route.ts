// app/api/admin/users/suggest-username/route.ts — Auto-suggest unique username from Full Name for Admin quick user creation
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { userRepo } from '@/lib/repository/user-repository';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(['admin', 'educator'], req as any);
  if ('error' in auth) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const fullName = searchParams.get('name') || '';
    const excludeUserId = searchParams.get('excludeUserId') || undefined;

    if (!fullName.trim()) {
      return NextResponse.json({ username: '', defaultPassword: '' });
    }

    const username = await userRepo.suggestUniqueUsername(fullName, excludeUserId);
    const defaultPassword = `${username}@123`;

    return NextResponse.json({
      success: true,
      username,
      defaultPassword,
      suggestedEmail: `${username}@school.edu`
    });
  } catch (error: any) {
    console.error('Suggest username error:', error);
    return NextResponse.json({ error: error.message || 'Internal error' }, { status: 500 });
  }
}
