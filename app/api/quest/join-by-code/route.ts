// app/api/quest/join-by-code/route.ts — Join test/quest by access code
import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/repository/db';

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

    const { db } = await connectToDatabase();
    const testsCollection = db.collection('tests');

    // Find test that contains the matching access code
    const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const test = await testsCollection.findOne({
      $or: [
        { 'accessCodes.code': { $regex: new RegExp(`^${escaped}$`, 'i') } },
        { accessCode: { $regex: new RegExp(`^${escaped}$`, 'i') } }
      ]
    });

    if (!test) {
      return NextResponse.json(
        { success: false, error: 'Mã truy cập không tồn tại' },
        { status: 404 }
      );
    }

    // Find matching access code from array or direct field
    let matchedCode: any = Array.isArray(test.accessCodes)
      ? test.accessCodes.find(
          (c: any) => c?.code && String(c.code).trim().toLowerCase() === code.toLowerCase()
        )
      : null;

    if (!matchedCode && test.accessCode && String(test.accessCode).trim().toLowerCase() === code.toLowerCase()) {
      matchedCode = { code: test.accessCode, name: test.title || 'Mã truy cập' };
    }

    if (!matchedCode) {
      return NextResponse.json(
        { success: false, error: 'Mã truy cập không tồn tại' },
        { status: 404 }
      );
    }

    // Check expiration date if configured
    if (matchedCode.expiresAt) {
      const expiryDate = new Date(matchedCode.expiresAt);
      if (!isNaN(expiryDate.getTime()) && expiryDate.getTime() <= Date.now()) {
        return NextResponse.json(
          { success: false, error: 'Mã truy cập đã hết hạn' },
          { status: 403 }
        );
      }
    }

    const levelId = test.id || test._id?.toString();

    return NextResponse.json({
      success: true,
      levelId,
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
