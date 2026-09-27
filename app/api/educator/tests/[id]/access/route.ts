// app/api/educator/tests/[id]/access/route.ts — Access management API route for educator tests
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { testRepo, userRepo, groupRepo } from '@/lib/repository';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(['educator', 'admin'], req);
  if ('error' in auth) return auth.error;

  const userRole = auth.user.role;
  const userId = auth.user.id;

  const { id } = await params;

  try {
    const test = await testRepo.findRawById(id);

    if (!test) {
      return NextResponse.json({ error: 'Test not found' }, { status: 404 });
    }

    // Role-based authorization: educators can only view access for their own tests; admins can view any
    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json({ error: 'Forbidden. You can only view access for your own tests.' }, { status: 403 });
    }

    const rawAllowed: string[] = Array.isArray(test.allowedUsers) ? test.allowedUsers : [];
    const rawAllowedGroups: string[] = Array.isArray(test.allowedGroupIds)
      ? test.allowedGroupIds
      : (Array.isArray(test.allowedGroups) ? test.allowedGroups : []);

    // Fetch user details for allowed user IDs or emails
    const [users, groups] = await Promise.all([
      testRepo.getAccessProfiles(rawAllowed),
      groupRepo.getGroupsByIds(rawAllowedGroups)
    ]);

    return NextResponse.json({
      testId: test.id,
      title: test.title,
      allowedUsers: users,
      allowedUserIds: rawAllowed,
      allowedGroups: groups,
      allowedGroupIds: rawAllowedGroups,
      isRestricted: rawAllowed.length > 0 || rawAllowedGroups.length > 0,
      accessCode: test.accessCode || (Array.isArray(test.accessCodes) && test.accessCodes[0]?.code) || ""
    });
  } catch (error) {
    console.error('GET Educator Test Access Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(['educator', 'admin'], req);
  if ('error' in auth) return auth.error;

  const userRole = auth.user.role;
  const userId = auth.user.id;

  const { id } = await params;

  try {
    const test = await testRepo.findRawById(id);

    if (!test) {
      return NextResponse.json({ error: 'Test not found' }, { status: 404 });
    }

    // Role-based authorization: educators can only modify access for their own tests; admins can modify any
    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json({ error: 'Forbidden. You can only manage access for your own tests.' }, { status: 403 });
    }

    const body = await req.json();

    if (body.action === "updatePasscode" || body.accessCode !== undefined) {
      const cleanAccessCode = typeof body.accessCode === "string" ? body.accessCode.trim().toUpperCase() : "";
      if (cleanAccessCode) {
        const conflict = await testRepo.findConflictingTestByAccessCode(cleanAccessCode, id);
        if (conflict) {
          return NextResponse.json({ error: "Passcode đã được dùng, chọn mã khác" }, { status: 400 });
        }
      }
      await testRepo.updateTest(id, {
        accessCode: cleanAccessCode,
        accessCodes: cleanAccessCode ? [{ code: cleanAccessCode, name: "Default Access Code", createdAt: new Date() }] : [],
        visibility: cleanAccessCode ? "code" : "public",
        isPublic: !cleanAccessCode
      });
      return NextResponse.json({
        success: true,
        testId: test.id,
        accessCode: cleanAccessCode,
        isPublic: !cleanAccessCode
      });
    }
    const currentAllowed: string[] = Array.isArray(test.allowedUsers) ? [...test.allowedUsers] : [];
    let updatedAllowed: string[] = currentAllowed;

    const currentAllowedGroups: string[] = Array.isArray(test.allowedGroupIds)
      ? [...test.allowedGroupIds]
      : (Array.isArray(test.allowedGroups) ? [...test.allowedGroups] : []);
    let updatedAllowedGroups: string[] = currentAllowedGroups;

    if (body.action === 'add') {
      const email = body.email ? String(body.email).trim().toLowerCase() : '';
      if (!email) {
        return NextResponse.json({ error: 'User email is required.' }, { status: 400 });
      }

      const user = await userRepo.findByEmail(email);
      if (!user) {
        return NextResponse.json({ error: `User with email "${email}" not found.` }, { status: 404 });
      }

      const targetId = user._id.toString();
      if (!updatedAllowed.includes(targetId)) {
        updatedAllowed.push(targetId);
      }
    } else if (body.action === 'remove') {
      let targetUserId = body.userId ? String(body.userId).trim() : '';
      const targetEmail = body.email ? String(body.email).trim().toLowerCase() : '';

      if (!targetUserId && !targetEmail) {
        return NextResponse.json({ error: 'User ID or email is required to remove.' }, { status: 400 });
      }

      if (targetEmail) {
        const user = await userRepo.findByEmail(targetEmail);
        if (user) {
          targetUserId = user._id.toString();
        }
      }

      updatedAllowed = updatedAllowed.filter(uid => uid !== targetUserId && uid !== targetEmail);
    } else if (body.action === 'addGroup') {
      const groupId = body.groupId ? String(body.groupId).trim() : '';
      if (!groupId) {
        return NextResponse.json({ error: 'Group ID is required.' }, { status: 400 });
      }
      if (!updatedAllowedGroups.includes(groupId)) {
        updatedAllowedGroups.push(groupId);
      }
    } else if (body.action === 'removeGroup') {
      const groupId = body.groupId ? String(body.groupId).trim() : '';
      if (!groupId) {
        return NextResponse.json({ error: 'Group ID is required.' }, { status: 400 });
      }
      updatedAllowedGroups = updatedAllowedGroups.filter(gid => gid !== groupId);
    } else if (Array.isArray(body.allowedUsers) || Array.isArray(body.allowedGroupIds)) {
      if (Array.isArray(body.allowedUsers)) {
        updatedAllowed = body.allowedUsers.map((uid: any) => String(uid).trim()).filter(Boolean);
      }
      if (Array.isArray(body.allowedGroupIds)) {
        updatedAllowedGroups = body.allowedGroupIds.map((gid: any) => String(gid).trim()).filter(Boolean);
      }
    } else {
      return NextResponse.json({ error: 'Invalid access update payload.' }, { status: 400 });
    }

    await testRepo.updateTest(id, {
      allowedUsers: updatedAllowed,
      allowedGroupIds: updatedAllowedGroups,
      allowedGroups: updatedAllowedGroups
    });

    // Fetch refreshed user and group profiles
    const [updatedUserProfiles, updatedGroupProfiles] = await Promise.all([
      testRepo.getAccessProfiles(updatedAllowed),
      groupRepo.getGroupsByIds(updatedAllowedGroups)
    ]);

    return NextResponse.json({
      success: true,
      testId: test.id,
      allowedUsers: updatedUserProfiles,
      allowedUserIds: updatedAllowed,
      allowedGroups: updatedGroupProfiles,
      allowedGroupIds: updatedAllowedGroups,
      isRestricted: updatedAllowed.length > 0 || updatedAllowedGroups.length > 0
    });
  } catch (error) {
    console.error('PATCH Educator Test Access Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
