// app/api/groups/[groupId]/tests/route.ts — Assign / Unassign Tests to Group Cohort
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { connectToDatabase } from '@/lib/repository/db';
import { ObjectId } from 'mongodb';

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
    const { db } = await connectToDatabase();

    // 1. Verify Group exists and user has authorization
    const groupFilter: any = /^[0-9a-fA-F]{24}$/.test(groupId)
      ? { $or: [{ _id: new ObjectId(groupId) }, { id: groupId }] }
      : { id: groupId };

    const group = await db.collection('groups').findOne(groupFilter);
    if (!group) {
      return NextResponse.json(
        { error: 'Group not found / Không tìm thấy nhóm' },
        { status: 404 }
      );
    }

    if (
      userRole !== 'admin' &&
      String(group.educatorId) !== String(userId) &&
      String(group.createdBy) !== String(userId)
    ) {
      return NextResponse.json(
        { error: 'Forbidden / Bạn không có quyền quản lý bài thi nhóm này' },
        { status: 403 }
      );
    }

    const resolvedGroupId = group._id.toString();

    // 2. Parse request body: action ('assign' | 'unassign') and testId
    const body = await req.json();
    const { testId, action } = body;

    if (!testId || typeof testId !== 'string') {
      return NextResponse.json(
        { error: 'testId is required / Mã bài thi là bắt buộc' },
        { status: 400 }
      );
    }

    if (action !== 'assign' && action !== 'unassign') {
      return NextResponse.json(
        { error: 'Action must be "assign" or "unassign"' },
        { status: 400 }
      );
    }

    // 3. Find target test
    const testFilter: any = /^[0-9a-fA-F]{24}$/.test(testId)
      ? { $or: [{ _id: new ObjectId(testId) }, { id: testId }] }
      : { id: testId };

    const targetTest = await db.collection('tests').findOne(testFilter);
    if (!targetTest) {
      return NextResponse.json(
        { error: 'Test not found / Không tìm thấy bài thi' },
        { status: 404 }
      );
    }

    const updateDoc: any = {};
    if (action === 'assign') {
      // Add groupId to allowedGroupIds without touching ANY other flag
      updateDoc.$addToSet = {
        allowedGroupIds: resolvedGroupId,
        allowedGroups: resolvedGroupId
      };
    } else {
      // Remove groupId from allowedGroupIds without touching ANY other flag
      updateDoc.$pull = {
        allowedGroupIds: resolvedGroupId,
        allowedGroups: resolvedGroupId
      };
    }

    await db.collection('tests').updateOne(testFilter, updateDoc);

    const updatedTest = await db.collection('tests').findOne(testFilter);
    const updatedGroupIds = Array.isArray(updatedTest?.allowedGroupIds)
      ? updatedTest.allowedGroupIds
      : [];

    return NextResponse.json({
      success: true,
      message:
        action === 'assign'
          ? `Giao bài thi "${targetTest.title}" cho nhóm thành công`
          : `Gỡ bài thi "${targetTest.title}" khỏi nhóm thành công`,
      testId,
      action,
      allowedGroupIds: updatedGroupIds
    });
  } catch (error: any) {
    console.error(`POST /api/groups/${groupId}/tests Error:`, error);
    return NextResponse.json(
      { error: error?.message || 'Failed to update test assignment' },
      { status: 500 }
    );
  }
}
