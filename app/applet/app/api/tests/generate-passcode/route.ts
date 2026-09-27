// app/api/tests/generate-passcode/route.ts — Generate a unique random assessment passcode
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { testRepo } from '@/lib/repository';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(['educator', 'admin'], req);
  if ('error' in auth) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const prefix = (searchParams.get('prefix') || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

    const code = await testRepo.generateUniqueAccessCode(prefix);

    return NextResponse.json({
      success: true,
      passcode: code,
      accessCode: code
    });
  } catch (error) {
    console.error('Error generating unique passcode:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
