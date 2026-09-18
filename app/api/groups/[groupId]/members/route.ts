// app/api/groups/[groupId]/members/route.ts — Member management for Cohorts/Groups
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { groupRepo } from '@/lib/repository';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> }
) {
  const auth = await requireAuth(['educator', 'admin'], req);
  if ('error' in auth) return auth.error;

  const { groupId } = await params;
  const userId = auth.user.id;
  const userRole = auth.user.role;

  try {
    const group = await groupRepo.getGroupById(groupId);
    if (!group) {
      return NextResponse.json({ error: 'Group not found / Không tìm thấy nhóm' }, { status: 404 });
    }

    if (userRole !== 'admin' && String(group.educatorId) !== String(userId) && String(group.createdBy) !== String(userId)) {
      return NextResponse.json({ error: 'Forbidden / Bạn không có quyền quản lý thành viên nhóm này' }, { status: 403 });
    }

    const body = await req.json();
    let emailsToAdd: string[] = [];

    if (Array.isArray(body.emails)) {
      emailsToAdd = body.emails;
    } else if (typeof body.email === 'string') {
      emailsToAdd = [body.email];
    } else if (typeof body.emails === 'string') {
      emailsToAdd = body.emails.split(/[\n,;]+/).map((s: string) => s.trim()).filter(Boolean);
    }

    if (emailsToAdd.length === 0) {
      return NextResponse.json(
        { error: 'At least one student email is required / Vui lòng cung cấp ít nhất một email học sinh' },
        { status: 400 }
      );
    }

    const updatedGroup = await groupRepo.addStudentsToGroup(groupId, emailsToAdd);

    return NextResponse.json({
      success: true,
      message: `Added students to group successfully / Đã thêm học sinh vào lớp thành công`,
      group: updatedGroup
    });
  } catch (error: any) {
    console.error(`POST /api/groups/${groupId}/members Error:`, error);
    return NextResponse.json({ error: error?.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> }
) {
  const auth = await requireAuth(['educator', 'admin'], req);
  if ('error' in auth) return auth.error;

  const { groupId } = await params;
  const userId = auth.user.id;
  const userRole = auth.user.role;

  try {
    const group = await groupRepo.getGroupById(groupId);
    if (!group) {
      return NextResponse.json({ error: 'Group not found / Không tìm thấy nhóm' }, { status: 404 });
    }

    if (userRole !== 'admin' && String(group.educatorId) !== String(userId) && String(group.createdBy) !== String(userId)) {
      return NextResponse.json({ error: 'Forbidden / Bạn không có quyền quản lý thành viên nhóm này' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const queryEmail = searchParams.get('email');

    let emailsToRemove: string[] = [];
    if (queryEmail) {
      emailsToRemove = [queryEmail];
    } else {
      try {
        const body = await req.json();
        if (Array.isArray(body.emails)) {
          emailsToRemove = body.emails;
        } else if (typeof body.email === 'string') {
          emailsToRemove = [body.email];
        }
      } catch (e) {
        // No body provided
      }
    }

    if (emailsToRemove.length === 0) {
      return NextResponse.json(
        { error: 'Email of student to remove is required / Vui lòng cung cấp email học sinh cần xóa' },
        { status: 400 }
      );
    }

    let updatedGroup;
    if (emailsToRemove.length === 1) {
      updatedGroup = await groupRepo.removeStudentFromGroup(groupId, emailsToRemove[0]);
    } else {
      updatedGroup = await groupRepo.removeStudentsFromGroup(groupId, emailsToRemove);
    }

    return NextResponse.json({
      success: true,
      message: 'Student removed from group successfully / Đã xóa học sinh khỏi nhóm thành công',
      group: updatedGroup
    });
  } catch (error: any) {
    console.error(`DELETE /api/groups/${groupId}/members Error:`, error);
    return NextResponse.json({ error: error?.message || 'Internal Server Error' }, { status: 500 });
  }
}
