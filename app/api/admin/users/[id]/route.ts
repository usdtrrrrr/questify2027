import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository, userRepo } from '@/lib/repository';
import bcrypt from 'bcryptjs';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin'], req as any);
  if ('error' in auth) return auth.error;

  const { id } = await params;

  try {
    const user = await userRepo.getUserById(id);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    return NextResponse.json({ user });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin'], req as any);
  if ('error' in auth) return auth.error;

  const currentUserId = auth.user.id;
  const { id } = await params;

  try {
    const body = await req.json();
    const {
      role,
      status,
      displayName,
      email,
      username,
      schoolName,
      gradeLevel,
      subjectSpecialty,
      bio,
      password
    } = body;

    const updates: {
      role?: string;
      status?: string;
      displayName?: string;
      email?: string;
      username?: string;
      schoolName?: string;
      gradeLevel?: string;
      subjectSpecialty?: string;
      bio?: string;
      passwordHash?: string;
    } = {};

    // Validate role if provided
    if (typeof role === 'string' && role) {
      if (!['admin', 'educator', 'user'].includes(role)) {
        return NextResponse.json({ error: 'Invalid role. Must be admin, educator, or user.' }, { status: 400 });
      }
      if (id === currentUserId && role !== 'admin') {
        return NextResponse.json({ error: 'Cannot demote your own admin account.' }, { status: 400 });
      }
      updates.role = role;
    }

    // Validate status if provided
    if (typeof status === 'string' && status) {
      if (!['active', 'suspended', 'inactive'].includes(status)) {
        return NextResponse.json({ error: 'Invalid status. Must be active, suspended, or inactive.' }, { status: 400 });
      }
      if (id === currentUserId && status !== 'active') {
        return NextResponse.json({ error: 'Cannot suspend or deactivate your own admin account.' }, { status: 400 });
      }
      updates.status = status;
    }

    // Validate email if provided
    if (typeof email === 'string') {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return NextResponse.json({ error: 'Valid email address is required.' }, { status: 400 });
      }
      const isTaken = await userRepo.isEmailTaken(cleanEmail, id);
      if (isTaken) {
        return NextResponse.json({ error: `Email "${cleanEmail}" is already in use by another account.` }, { status: 409 });
      }
      updates.email = cleanEmail;
    }

    // Validate username if provided
    if (typeof username === 'string') {
      const cleanUsername = username.trim().toLowerCase().replace(/^@/, '');
      if (cleanUsername) {
        if (!/^[a-z0-9_-]{3,24}$/.test(cleanUsername)) {
          return NextResponse.json({
            error: 'Username must be 3-24 characters containing only letters, numbers, underscores, or hyphens.'
          }, { status: 400 });
        }
        const isTaken = await userRepo.isUsernameTaken(cleanUsername, id);
        if (isTaken) {
          return NextResponse.json({ error: `Username "@${cleanUsername}" is already taken.` }, { status: 409 });
        }
      }
      updates.username = cleanUsername;
    }

    // Validate password reset if provided
    if (typeof password === 'string' && password.trim().length > 0) {
      if (password.trim().length < 6) {
        return NextResponse.json({ error: 'Password must be at least 6 characters long.' }, { status: 400 });
      }
      updates.passwordHash = await bcrypt.hash(password.trim(), 10);
    }

    // Optional profile fields
    if (typeof displayName === 'string') updates.displayName = displayName.trim();
    if (typeof schoolName === 'string') updates.schoolName = schoolName.trim();
    if (typeof gradeLevel === 'string') updates.gradeLevel = gradeLevel.trim();
    if (typeof subjectSpecialty === 'string') updates.subjectSpecialty = subjectSpecialty.trim();
    if (typeof bio === 'string') updates.bio = bio.trim();

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No update payload provided.' }, { status: 400 });
    }

    const updatedUser = await userRepo.adminUpdateUser(id, updates);
    if (!updatedUser) {
      return NextResponse.json({ error: 'User not found or update failed.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      user: updatedUser,
      role: updatedUser.role,
      status: updatedUser.status
    });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const currentUserId = auth.user.id;
  const { id } = await params;

  if (id === currentUserId) {
    return NextResponse.json({ error: 'Cannot delete your own admin account' }, { status: 400 });
  }

  try {
    const success = await repository.deleteUser(id);
    if (!success) {
      return NextResponse.json({ error: 'User not found or already deleted' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
