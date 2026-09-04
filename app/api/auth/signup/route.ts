import { NextResponse } from 'next/server';
import { userRepo } from '@/lib/repository/user-repository';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password required' }, { status: 400 });
    }
    
    const existing = await userRepo.findByEmail(email);
    if (existing) {
      return NextResponse.json({ error: 'User already exists' }, { status: 400 });
    }
    
    const passwordHash = await bcrypt.hash(password, 10);
    await userRepo.create({
      email,
      passwordHash,
      role: 'user',
      createdAt: new Date()
    });
    
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

