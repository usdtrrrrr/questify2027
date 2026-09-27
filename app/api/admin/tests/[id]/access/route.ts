import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository, groupRepo } from '@/lib/repository';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const { id } = await params;

  try {
    const test = await repository.getTestById(id);
    if (!test) {
      return NextResponse.json({ error: 'Test not found' }, { status: 404 });
    }

    const rawAllowed = Array.isArray(test.allowedUsers) ? test.allowedUsers : [];
    const rawAllowedGroups = Array.isArray(test.allowedGroupIds)
      ? test.allowedGroupIds
      : (Array.isArray(test.allowedGroups) ? test.allowedGroups : []);

    const [users, groups] = await Promise.all([
      repository.getUsersByIds(rawAllowed),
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
    console.error('GET Test Access Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const { id } = await params;

  try {
    const test = await repository.getTestById(id);
    if (!test) {
      return NextResponse.json({ error: 'Test not found' }, { status: 404 });
    }

    const body = await req.json();

    if (body.action === "updatePasscode" || body.accessCode !== undefined) {
      const cleanAccessCode = typeof body.accessCode === "string" ? body.accessCode.trim().toUpperCase() : "";
      if (cleanAccessCode) {
        const conflict = await repository.findConflictingTestByAccessCode(cleanAccessCode, id);
        if (conflict) {
          return NextResponse.json({ error: "Passcode đã được dùng, chọn mã khác" }, { status: 400 });
        }
      }
      await repository.updateTest(id, {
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
      const email = body.email ? String(body.email).trim() : '';
      if (!email) {
        return NextResponse.json({ error: 'User email is required.' }, { status: 400 });
      }

      const user = await repository.getUserByEmail(email);
      if (!user) {
        return NextResponse.json({ error: `User with email "${email}" not found.` }, { status: 404 });
      }

      const targetId = user._id;
      if (!updatedAllowed.includes(targetId)) {
        updatedAllowed.push(targetId);
      }
    } else if (body.action === 'remove') {
      let targetUserId = body.userId ? String(body.userId).trim() : '';
      const targetEmail = body.email ? String(body.email).trim() : '';
      
      if (!targetUserId && !targetEmail) {
        return NextResponse.json({ error: 'User ID or email is required to remove.' }, { status: 400 });
      }

      if (targetEmail) {
        const user = await repository.getUserByEmail(targetEmail);
        if (user) {
          targetUserId = user._id;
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

    await repository.updateTest(id, {
      allowedUsers: updatedAllowed,
      allowedGroupIds: updatedAllowedGroups,
      allowedGroups: updatedAllowedGroups
    });

    const [updatedUserProfiles, updatedGroupProfiles] = await Promise.all([
      repository.getUsersByIds(updatedAllowed),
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
    console.error('PATCH Test Access Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
