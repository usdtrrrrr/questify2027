// app/api/educator/tests/[id]/route.ts — Educator individual test management API route
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { testRepo, questionBankRepo, statsRepo } from '@/lib/repository';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['educator', 'admin'], req);
  if ('error' in auth) return auth.error;

  const userRole = auth.user.role;
  const userId = auth.user.id;

  const { id } = await params;

  try {
    const test = await testRepo.findRawById(id);

    if (!test) {
      return NextResponse.json({ error: 'Test not found.' }, { status: 404 });
    }

    // Role-based authorization: educators can only access their own tests; admins can access any
    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json({ error: 'Forbidden. You can only view and manage your own tests.' }, { status: 403 });
    }

    // Fetch questions and real-time performance statistics for this test
    const testIdsToMatch = [test.id, test._id.toString()].filter(Boolean);
    const passingThreshold = Number(test.passing_threshold ?? 75);

    const [safeQuestions, testStats] = await Promise.all([
      questionBankRepo.getQuestionsForTest(test.id),
      statsRepo.getSingleTestStats(testIdsToMatch, passingThreshold)
    ]);

    return NextResponse.json({
      test: {
        _id: test._id.toString(),
        id: test.id,
        title: test.title,
        description: test.description || '',
        category: test.category || 'General',
        testCategory: test.testCategory || '',
        difficulty: test.difficulty || 'Medium',
        duration: test.duration || '40m',
        passing_threshold: passingThreshold,
        is_published: !!test.is_published,
        tags: Array.isArray(test.tags) ? test.tags : [],
        accessCode: test.accessCode || (Array.isArray(test.accessCodes) && test.accessCodes[0]?.code) || '',
        accessCodes: Array.isArray(test.accessCodes) ? test.accessCodes : [],
        visibility: test.visibility || (test.accessCode ? 'code' : 'public'),
        allowedModes: (Array.isArray(test.allowedModes) && test.allowedModes.length > 0) ? test.allowedModes : ['test'],
        allowedUsers: Array.isArray(test.allowedUsers) ? test.allowedUsers : [],
        allowedGroupIds: Array.isArray(test.allowedGroupIds) ? test.allowedGroupIds : (Array.isArray(test.allowedGroups) ? test.allowedGroups : []),
        allowedGroups: Array.isArray(test.allowedGroups) ? test.allowedGroups : (Array.isArray(test.allowedGroupIds) ? test.allowedGroupIds : []),
        createdBy: test.createdBy,
        createdAt: test.createdAt
      },
      questions: safeQuestions,
      stats: testStats
    });
  } catch (error) {
    console.error('Error fetching test for educator:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['educator', 'admin'], req);
  if ('error' in auth) return auth.error;

  const userRole = auth.user.role;
  const userId = auth.user.id;

  const { id } = await params;

  try {
    const test = await testRepo.findRawById(id);

    if (!test) {
      return NextResponse.json({ error: 'Test not found.' }, { status: 404 });
    }

    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json({ error: 'Forbidden. You can only edit your own tests.' }, { status: 403 });
    }

    const body = await req.json();
    const updateFields: any = {};

    if (body.title !== undefined) updateFields.title = body.title.trim();
    if (body.description !== undefined) updateFields.description = body.description.trim();
    if (body.category !== undefined) updateFields.category = body.category.trim();
    if (body.testCategory !== undefined) updateFields.testCategory = typeof body.testCategory === 'string' ? body.testCategory.trim() : '';
    if (body.difficulty !== undefined) updateFields.difficulty = body.difficulty;
    if (body.duration !== undefined) updateFields.duration = body.duration;
    if (body.passing_threshold !== undefined) updateFields.passing_threshold = Number(body.passing_threshold);
    if (body.is_published !== undefined) updateFields.is_published = !!body.is_published;

    if (body.accessCode !== undefined) {
      const cleanAccessCode = typeof body.accessCode === 'string' ? body.accessCode.trim().toUpperCase() : '';
      if (cleanAccessCode) {
        const conflict = await testRepo.findConflictingTestByAccessCode(cleanAccessCode, id);
        if (conflict) {
          return NextResponse.json({
            error: 'Passcode đã được dùng, chọn mã khác'
          }, { status: 400 });
        }
      }
      updateFields.accessCode = cleanAccessCode;
      if (cleanAccessCode) {
        updateFields.accessCodes = [{ code: cleanAccessCode, name: 'Default Access Code', createdAt: new Date() }];
        updateFields.visibility = 'code';
        updateFields.accessControl = 'restricted';
        updateFields.isPublic = false;
      } else {
        updateFields.accessCodes = [];
        updateFields.visibility = 'public';
        updateFields.accessControl = 'public';
        updateFields.isPublic = true;
      }
    }

    if (body.tags !== undefined) {
      if (Array.isArray(body.tags)) {
        updateFields.tags = body.tags
          .filter((t: any) => typeof t === 'string' && t.trim().length > 0)
          .map((t: string) => t.trim());
      } else {
        updateFields.tags = [];
      }
    }

    if (body.allowedModes !== undefined) {
      if (!Array.isArray(body.allowedModes) || body.allowedModes.length === 0 || !body.allowedModes.every((m: any) => m === 'train' || m === 'test' || m === 'perfect')) {
        return NextResponse.json({ error: 'allowedModes must be a non-empty array containing only "train", "test" and/or "perfect"' }, { status: 400 });
      }
      updateFields.allowedModes = Array.from(new Set(body.allowedModes));
    }

    await testRepo.updateTest(id, updateFields);

    return NextResponse.json({ success: true, updated: updateFields });
  } catch (error) {
    console.error('Error updating educator test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  return PATCH(req, ctx);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['educator', 'admin'], req);
  if ('error' in auth) return auth.error;

  const userRole = auth.user.role;
  const userId = auth.user.id;

  const { id } = await params;

  try {
    const test = await testRepo.findRawById(id);

    if (!test) {
      return NextResponse.json({ error: 'Test not found.' }, { status: 404 });
    }

    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json({ error: 'Forbidden. You can only delete your own tests.' }, { status: 403 });
    }

    // Delete the test and unlink questions (preserving questions in question bank)
    await testRepo.deleteTest(id);

    return NextResponse.json({ success: true, message: 'Test deleted successfully. Questions remain preserved in the question bank.' });
  } catch (error) {
    console.error('Error deleting educator test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

