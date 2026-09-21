// app/api/quest/join-by-code/route.ts — Join test/quest by access code
import { NextResponse } from 'next/server';
import { repository } from '@/lib/repository';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawCode = body?.code;

    if (!rawCode || typeof rawCode !== 'string' || !rawCode.trim()) {
      return NextResponse.json(
        { success: false, error: 'Vui lòng cung cấp mã truy cập hợp lệ.' },
        { status: 400 }
      );
    }

    const code = rawCode.trim();

    // Use repository method to encapsulate database queries
    const result = await repository.findTestByAccessCode(code);

    if (!result || !result.test) {
      return NextResponse.json(
        { success: false, error: 'Mã truy cập không tồn tại' },
        { status: 404 }
      );
    }

    const { test, matchedCode } = result;

    if (matchedCode.isExpired) {
      return NextResponse.json(
        { success: false, error: 'Mã truy cập đã hết hạn' },
        { status: 403 }
      );
    }

    const testId = test.id || test._id?.toString();

    return NextResponse.json({
      success: true,
      testId,
      levelId: testId,
      codeName: matchedCode.name || undefined
    });
  } catch (error: any) {
    console.error('Error joining quest by access code:', error);
    return NextResponse.json(
      { success: false, error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

