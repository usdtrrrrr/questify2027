import { NextResponse } from 'next/server';
import { userRepo } from '@/lib/repository/user-repository';
import { settingsRepo } from '@/lib/repository/settings-repository';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  try {
    const siteSettings = await settingsRepo.getSettings();

    // 1. Check if public registration is enabled
    if (!siteSettings.allowRegistration) {
      return NextResponse.json({
        error: 'Public user registration is currently disabled by the system administrator. Please contact your instructor or administrator for an invite.'
      }, { status: 403 });
    }

    const { email, password, confirmPassword, username, displayName } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password required' }, { status: 400 });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return NextResponse.json({ error: 'Passwords do not match / Mật khẩu xác nhận không khớp' }, { status: 400 });
    }

    // Safe password validation: at least 8 chars, must contain letters and numbers
    if (typeof password !== 'string' || password.length < 8) {
      return NextResponse.json({
        error: 'Password must be at least 8 characters long / Mật khẩu phải có ít nhất 8 ký tự'
      }, { status: 400 });
    }

    const hasLetter = /[A-Za-z]/.test(password);
    const hasDigit = /[0-9]/.test(password);
    if (!hasLetter || !hasDigit) {
      return NextResponse.json({
        error: 'Password must contain both letters and numbers for security / Mật khẩu phải bao gồm cả chữ cái và số để bảo mật'
      }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();

    // 2. Check allowed email domains restriction if set
    if (siteSettings.allowedEmailDomains && siteSettings.allowedEmailDomains.trim()) {
      const allowed = siteSettings.allowedEmailDomains
        .split(',')
        .map(d => d.trim().toLowerCase().replace(/^@/, ''))
        .filter(Boolean);

      if (allowed.length > 0) {
        const userDomain = cleanEmail.split('@')[1];
        const isAllowedDomain = allowed.some(d => userDomain === d || userDomain.endsWith('.' + d));
        if (!isAllowedDomain) {
          return NextResponse.json({
            error: `Registration is restricted to authorized domains: ${allowed.map(d => `@${d}`).join(', ')}`
          }, { status: 403 });
        }
      }
    }

    const existingEmail = await userRepo.findByEmail(cleanEmail);
    if (existingEmail) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 409 });
    }

    if (!username || typeof username !== 'string' || !username.trim()) {
      return NextResponse.json({
        error: 'Username is required / Tên đăng nhập là bắt buộc'
      }, { status: 400 });
    }

    const cleanUsername = username.trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9_-]{3,24}$/.test(cleanUsername)) {
      return NextResponse.json({
        error: 'Username must be 3-24 characters containing only letters, numbers, underscores, or hyphens'
      }, { status: 400 });
    }

    const isTaken = await userRepo.isUsernameTaken(cleanUsername);
    if (isTaken) {
      return NextResponse.json({ error: `Username "@${cleanUsername}" is already taken.` }, { status: 409 });
    }

    const defaultRole = siteSettings.defaultUserRole || 'user';
    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = await userRepo.create({
      email: cleanEmail,
      username: cleanUsername,
      displayName: displayName?.trim() || '',
      passwordHash,
      role: defaultRole,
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
        role: newUser.role,
        status: newUser.status || 'active'
      }
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}


