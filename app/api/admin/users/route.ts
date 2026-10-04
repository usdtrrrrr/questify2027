import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository, userRepo } from '@/lib/repository';
import bcrypt from 'bcryptjs';

export async function GET(req: Request) {
  const auth = await requireAuth(['admin'], req as any);
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const role = searchParams.get('role') || '';
  const status = searchParams.get('status') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '10');

  const result = await repository.listUsers({ search, role, status }, page, limit);

  return NextResponse.json(result);
}

export async function POST(req: Request) {
  const auth = await requireAuth(['admin'], req as any);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const {
      email,
      username,
      password,
      role = 'user',
      status = 'active',
      displayName = '',
      schoolName = '',
      gradeLevel = '',
      subjectSpecialty = '',
      bio = ''
    } = body;

    // Validate email
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json(
        { error: 'Valid email address is required.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    // Validate username (required for authentication)
    if (!username || typeof username !== 'string' || !username.trim()) {
      return NextResponse.json(
        { error: 'Username is required / Tên người dùng là bắt buộc.' },
        { status: 400 }
      );
    }

    const cleanUsername = username.trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9_-]{3,24}$/.test(cleanUsername)) {
      return NextResponse.json(
        { error: 'Username must be 3-24 characters containing only letters, numbers, underscores, or hyphens.' },
        { status: 400 }
      );
    }
    const isTaken = await userRepo.isUsernameTaken(cleanUsername);
    if (isTaken) {
      return NextResponse.json(
        { error: `Username "@${cleanUsername}" is already taken.` },
        { status: 409 }
      );
    }

    // Validate password
    if (!password || typeof password !== 'string' || password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    // Validate role
    if (!['user', 'educator', 'admin'].includes(role)) {
      return NextResponse.json(
        { error: 'Role must be one of "user", "educator", or "admin".' },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existing = await userRepo.findByEmail(cleanEmail);
    if (existing) {
      return NextResponse.json(
        { error: `User with email "${cleanEmail}" already exists.` },
        { status: 409 }
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user in database (generates and hashes 6-char alphanumeric loginCode)
    const newUser = await userRepo.create({
      email: cleanEmail,
      username: cleanUsername,
      passwordHash,
      loginCode: typeof body.loginCode === 'string' ? body.loginCode.trim().toUpperCase() : undefined,
      role,
      status: ['active', 'suspended', 'inactive'].includes(status) ? status : 'active',
      displayName: displayName.trim(),
      schoolName: schoolName.trim(),
      gradeLevel: gradeLevel.trim(),
      subjectSpecialty: subjectSpecialty.trim(),
      bio: bio.trim()
    });

    return NextResponse.json(
      {
        success: true,
        user: {
          _id: newUser._id,
          email: newUser.email,
          username: newUser.username,
          loginCode: newUser.loginCode,
          role: newUser.role,
          status: newUser.status || 'active',
          displayName: newUser.displayName,
          schoolName: newUser.schoolName,
          gradeLevel: newUser.gradeLevel,
          subjectSpecialty: newUser.subjectSpecialty,
          createdAt: newUser.createdAt
        }
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Admin Create User Error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
