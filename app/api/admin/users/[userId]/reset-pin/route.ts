// app/api/admin/users/[userId]/reset-pin/route.ts — Admin & Educator PIN Reset API Endpoint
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

    let customPin: string | undefined;
    try {
      const body = await req.json();
      if (body?.pin && typeof body.pin === 'string') {
        const cleanPin = body.pin.trim();
        if (/^\d{4}$/.test(cleanPin)) {
          customPin = cleanPin;
        }
      }
    } catch (e) {
      // Empty body is acceptable; random PIN will be generated
    }

    const result = await userRepo.updatePin(userId, customPin);
    if (!result.success) {
      return NextResponse.json({ error: 'User not found or unable to update PIN' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      pin: result.pin,
      message: `4-digit PIN updated successfully: ${result.pin}`
    });
  } catch (err: any) {
    console.error('Reset PIN error:', err);
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}
