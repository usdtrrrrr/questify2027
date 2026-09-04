// app/api/educator/tests/[id]/access/route.ts — Access management API route for educator tests
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { testRepo, userRepo } from '@/lib/repository';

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
    
    // Fetch user details for allowed user IDs or emails
    const users = await testRepo.getAccessProfiles(rawAllowed);

    return NextResponse.json({
      testId: test.id,
      title: test.title,
      allowedUsers: users,
      allowedUserIds: rawAllowed,
      isRestricted: rawAllowed.length > 0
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
    const currentAllowed: string[] = Array.isArray(test.allowedUsers) ? [...test.allowedUsers] : [];
    let updatedAllowed: string[] = currentAllowed;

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
    } else if (Array.isArray(body.allowedUsers)) {
      updatedAllowed = body.allowedUsers.map((uid: any) => String(uid).trim()).filter(Boolean);
    } else {
      return NextResponse.json({ error: 'Invalid access update payload.' }, { status: 400 });
    }

    await testRepo.updateTest(id, { allowedUsers: updatedAllowed });

    // Fetch refreshed user profiles
    const updatedUserProfiles = await testRepo.getAccessProfiles(updatedAllowed);

    return NextResponse.json({
      success: true,
      testId: test.id,
      allowedUsers: updatedUserProfiles,
      allowedUserIds: updatedAllowed,
      isRestricted: updatedAllowed.length > 0
    });
  } catch (error) {
    console.error('PATCH Educator Test Access Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
