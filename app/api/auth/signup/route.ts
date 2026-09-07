import { NextResponse } from 'next/server';
import { userRepo } from '@/lib/repository/user-repository';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  try {
    const { email, password, username, displayName } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password required' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existingEmail = await userRepo.findByEmail(cleanEmail);
    if (existingEmail) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 409 });
    }

    let cleanUsername = '';
    if (username && typeof username === 'string' && username.trim()) {
      cleanUsername = username.trim().toLowerCase();
      if (!/^[a-z0-9_-]{3,24}$/.test(cleanUsername)) {
        return NextResponse.json({
          error: 'Username must be 3-24 characters containing only letters, numbers, underscores, or hyphens'
        }, { status: 400 });
      }

      const isTaken = await userRepo.isUsernameTaken(cleanUsername);
      if (isTaken) {
        return NextResponse.json({ error: `Username "@${cleanUsername}" is already taken.` }, { status: 409 });
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = await userRepo.create({
      email: cleanEmail,
      username: cleanUsername,
      displayName: displayName?.trim() || '',
      passwordHash,
      role: 'user',
      status: 'active',
      createdAt: new Date()
    });

    return NextResponse.json({
      success: true,
      user: {
        id: newUser._id,
        email: newUser.email,
        username: newUser.username,
        displayName: newUser.displayName,
        status: newUser.status || 'active'
      }
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}


