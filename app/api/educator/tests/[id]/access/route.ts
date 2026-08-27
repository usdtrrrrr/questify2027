import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  const userRole = auth.user.role;
  const userId = auth.user.id;

  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();

    let test: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      try {
        test = await db.collection('tests').findOne({ _id: new ObjectId(id) });
      } catch (e) {}
    }
    if (!test) {
      test = await db.collection('tests').findOne({ id: id });
    }

    if (!test) {
      return NextResponse.json({ error: 'Test not found' }, { status: 404 });
    }

    // Role-based authorization: educators can only view access for their own tests; admins can view any
    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json({ error: 'Forbidden. You can only view access for your own tests.' }, { status: 403 });
    }

    const rawAllowed: string[] = Array.isArray(test.allowedUsers) ? test.allowedUsers : [];
    
    // Fetch user details for allowed user IDs or emails
    let users: any[] = [];
    if (rawAllowed.length > 0) {
      const objIds = rawAllowed.filter(uid => /^[0-9a-fA-F]{24}$/.test(uid)).map(uid => new ObjectId(uid));
      const foundUsers = await db.collection('users')
        .find({
          $or: [
            { _id: { $in: objIds } },
            { email: { $in: rawAllowed } }
          ]
        })
        .project({ _id: 1, email: 1, role: 1 })
        .toArray();

      users = foundUsers.map(u => ({
        _id: u._id.toString(),
        email: u.email,
        role: u.role || 'user'
      }));
    }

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
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  const userRole = auth.user.role;
  const userId = auth.user.id;

  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();

    let test: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      try {
        test = await db.collection('tests').findOne({ _id: new ObjectId(id) });
      } catch (e) {}
    }
    if (!test) {
      test = await db.collection('tests').findOne({ id: id });
    }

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

      const user = await db.collection('users').findOne({ email });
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
        const user = await db.collection('users').findOne({ email: targetEmail });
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

    await db.collection('tests').updateOne(
      { _id: test._id },
      { $set: { allowedUsers: updatedAllowed } }
    );

    // Fetch refreshed user profiles
    let updatedUserProfiles: any[] = [];
    if (updatedAllowed.length > 0) {
      const objIds = updatedAllowed.filter(uid => /^[0-9a-fA-F]{24}$/.test(uid)).map(uid => new ObjectId(uid));
      const foundUsers = await db.collection('users')
        .find({
          $or: [
            { _id: { $in: objIds } },
            { email: { $in: updatedAllowed } }
          ]
        })
        .project({ _id: 1, email: 1, role: 1 })
        .toArray();

      updatedUserProfiles = foundUsers.map(u => ({
        _id: u._id.toString(),
        email: u.email,
        role: u.role || 'user'
      }));
    }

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
