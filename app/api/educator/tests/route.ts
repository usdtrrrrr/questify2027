import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';

export async function GET(req: Request) {
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  const userId = auth.user.id;
  const userRole = auth.user.role;

  try {
    const { searchParams } = new URL(req.url);
    const filterMine = searchParams.get('mine') === 'true';
    
    // Admins see all tests by default (curriculum + custom), unless specifically filtering ?mine=true.
    // Educators see tests created by themselves.
    const shouldFilterByCreator = userRole !== 'admin' || filterMine;
    const tests = await repository.listTests(shouldFilterByCreator ? { createdBy: userId } : undefined);

    return NextResponse.json({ tests });
  } catch (error) {
    console.error('Error fetching educator tests:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  const userId = auth.user.id;

  try {
    const body = await req.json();
    const { title, description, category, tags, difficulty, duration, passing_threshold, allowedUsers, allowedModes, accessCode } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
    }

    const cleanAccessCode = typeof accessCode === 'string' ? accessCode.trim().toUpperCase() : '';

    if (cleanAccessCode) {
      const conflict = await repository.findConflictingTestByAccessCode(cleanAccessCode);
      if (conflict) {
        return NextResponse.json({
          error: `Mã truy cập "${cleanAccessCode}" đã được sử dụng bởi đề thi "${conflict.title || conflict.id}". Vui lòng chọn một mã truy cập khác.`
        }, { status: 400 });
      }
    }

    let validModes: string[] = ['test'];
    if (allowedModes !== undefined) {
      if (!Array.isArray(allowedModes) || allowedModes.length === 0 || !allowedModes.every((m: any) => m === 'train' || m === 'test' || m === 'perfect')) {
        return NextResponse.json({ error: "At least one mode ('train', 'test' or 'perfect') must be selected." }, { status: 400 });
      }
      validModes = Array.from(new Set(allowedModes));
    }

    let cleanTags: string[] = [];
    if (tags !== undefined) {
      if (Array.isArray(tags)) {
        cleanTags = tags
          .filter((t: any) => typeof t === 'string' && t.trim().length > 0)
          .map((t: string) => t.trim());
      }
    }

    const cleanTitle = title.trim();
    const testId = 'test_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);

    const newTest = await repository.createTest({
      id: testId,
      title: cleanTitle,
      description: description ? description.trim() : '',
      category: category ? category.trim() : 'General',
      tags: cleanTags,
      difficulty: difficulty || 'Medium',
      duration: duration ? duration.trim() : '40m',
      passing_threshold: Number(passing_threshold) || 75,
      image_url: '',
      certificate_enabled: true,
      is_published: false,
      accessCode: cleanAccessCode,
      accessCodes: cleanAccessCode ? [{ code: cleanAccessCode, name: 'Default Access Code', createdAt: new Date() }] : [],
      visibility: cleanAccessCode ? 'code' : 'public',
      isPublic: !cleanAccessCode,
      allowedUsers: Array.isArray(allowedUsers) ? allowedUsers : [],
      allowedModes: validModes,
      createdBy: userId
    });

    return NextResponse.json({
      success: true,
      test: newTest
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating educator test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
