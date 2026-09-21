// app/api/groups/route.ts — API route for listing and creating classes/cohorts (Groups)
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { groupRepo } from '@/lib/repository';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(['educator', 'admin'], req);
  if ('error' in auth) return auth.error;

  const userId = auth.user.id;
  const userRole = auth.user.role;

  if (!userId) {
    return NextResponse.json({ error: 'User ID not identified' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const showAll = searchParams.get('all') === 'true' && userRole === 'admin';

    let groups;
    if (showAll) {
      groups = await groupRepo.listAllGroups();
    } else {
      groups = await groupRepo.getGroupsByEducator(userId);
    }

    return NextResponse.json({
      success: true,
      groups
    });
  } catch (error: any) {
    console.error('GET /api/groups Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch groups' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(['educator', 'admin'], req);
  if ('error' in auth) return auth.error;

  const userId = auth.user.id;
  if (!userId) {
    return NextResponse.json({ error: 'User ID not identified' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { name, studentEmails, description, schoolName, gradeLevel } = body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json(
        { error: 'Group name is required / Tên lớp là bắt buộc' },
        { status: 400 }
      );
    }

    const newGroup = await groupRepo.createGroup({
      name: name.trim(),
      educatorId: userId,
      studentEmails: Array.isArray(studentEmails) ? studentEmails : [],
      description: typeof description === 'string' ? description.trim() : '',
      schoolName: typeof schoolName === 'string' ? schoolName.trim() : '',
      gradeLevel: typeof gradeLevel === 'string' ? gradeLevel.trim() : ''
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Group created successfully / Tạo nhóm thành công',
        group: newGroup
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('POST /api/groups Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to create group' },
      { status: 500 }
    );
  }
}
