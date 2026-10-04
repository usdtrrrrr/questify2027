// app/api/admin/users/[userId]/reset-login-code/route.ts — Admin & Educator 6-char Student Login Code Reset API
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { userRepo } from '@/lib/repository/user-repository';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  const auth = await requireAuth(['admin', 'educator'], req as any);
  if ('error' in auth) return auth.error;

  try {
    const { userId } = await context.params;
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    let customCode: string | undefined;
    try {
      const body = await req.json();
      if (body?.loginCode && typeof body.loginCode === 'string') {
        const clean = body.loginCode.trim().toUpperCase();
        if (/^[A-Z0-9]{6}$/.test(clean)) {
          customCode = clean;
        }
      }
    } catch {
      // Empty body is fine, random 6-character alphanumeric code will be generated
    }

    const result = await userRepo.updateLoginCode(userId, customCode);
    if (!result.success) {
      return NextResponse.json({ error: 'User not found or unable to update login code' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      loginCode: result.loginCode,
      message: `Student login code reset successfully: ${result.loginCode}`
    });
  } catch (err: any) {
    console.error('Reset student login code error:', err);
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}
