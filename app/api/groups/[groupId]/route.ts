// app/api/groups/[groupId]/route.ts — API route for single group operations (view, update, delete)
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { groupRepo } from '@/lib/repository';

export async function GET(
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

    // Role-based authorization: educators can only view their own groups, admins can view any
    if (userRole !== 'admin' && String(group.educatorId) !== String(userId) && String(group.createdBy) !== String(userId)) {
      return NextResponse.json({ error: 'Forbidden / Bạn không có quyền xem nhóm này' }, { status: 403 });
    }

    return NextResponse.json({
      success: true,
      group
    });
  } catch (error: any) {
    console.error(`GET /api/groups/${groupId} Error:`, error);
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
      return NextResponse.json({ error: 'Forbidden / Bạn không có quyền xóa nhóm này' }, { status: 403 });
    }

    const deleted = await groupRepo.deleteGroup(groupId);
    if (!deleted) {
      return NextResponse.json({ error: 'Failed to delete group' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Group deleted successfully / Xóa nhóm thành công'
    });
  } catch (error: any) {
    console.error(`DELETE /api/groups/${groupId} Error:`, error);
    return NextResponse.json({ error: error?.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(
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
      return NextResponse.json({ error: 'Forbidden / Bạn không có quyền chỉnh sửa nhóm này' }, { status: 403 });
    }

    const body = await req.json();
    const { name, description, schoolName, gradeLevel } = body;

    const updated = await groupRepo.updateGroup(groupId, {
      name,
      description,
      schoolName,
      gradeLevel
    });
    return NextResponse.json({
      success: true,
      message: 'Group updated successfully / Cập nhật nhóm thành công',
      group: updated
    });
  } catch (error: any) {
    console.error(`PATCH /api/groups/${groupId} Error:`, error);
    return NextResponse.json({ error: error?.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ groupId: string }> }
) {
  return PATCH(req, context);
}
