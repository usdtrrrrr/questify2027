// app/api/profile/password/route.ts — API route for authenticated user password or student login code updates
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { userRepo } from '@/lib/repository/user-repository';
import { resolveAccountCredentialType } from '@/lib/utils/profile-helpers';
import bcrypt from 'bcryptjs';

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Unauthorized. Please sign in to update your credentials.' },
        { status: 401 }
      );
    }

    const userId = (session.user as any).id;
    const userEmail = session.user.email?.trim().toLowerCase();

    if (!userId && !userEmail) {
      return NextResponse.json(
        { error: 'User identifier not found in active session.' },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { currentPassword, newPassword, confirmPassword, credentialType: requestedType } = body || {};

    // Query raw user document including passwordHash & loginCodeHash
    let user = null;
    if (userId) {
      user = await userRepo.findById(userId);
    }
    if (!user && userEmail) {
      user = await userRepo.findByEmail(userEmail);
    }

    if (!user) {
      return NextResponse.json(
        { error: 'User record not found.' },
        { status: 404 }
      );
    }

    const effectiveCredentialType =
      requestedType === 'login-code' || requestedType === 'password'
        ? requestedType
        : resolveAccountCredentialType({
            role: user.role || (session.user as any).role,
            sessionAuthType: (session.user as any).authType || null,
            email: user.email,
            username: user.username,
            hasLoginCode: Boolean(user.loginCodeHash || user.pinHash),
            hasPassword: Boolean(user.passwordHash)
          });

    if (effectiveCredentialType === 'login-code') {
      const cleanCurrent = typeof currentPassword === 'string' ? currentPassword.trim().toUpperCase() : '';
      const cleanNew = typeof newPassword === 'string' ? newPassword.trim().toUpperCase() : '';
      const cleanConfirm = typeof confirmPassword === 'string' ? confirmPassword.trim().toUpperCase() : '';

      if (!cleanCurrent) {
        return NextResponse.json({ error: 'Vui lòng nhập mã đăng nhập hiện tại.' }, { status: 400 });
      }
      if (!cleanNew || !/^[A-Z0-9]{6}$/.test(cleanNew)) {
        return NextResponse.json(
          { error: 'Mã đăng nhập mới phải gồm đúng 6 ký tự chữ hoặc số.' },
          { status: 400 }
        );
      }
      if (cleanNew !== cleanConfirm) {
        return NextResponse.json(
          { error: 'Mã đăng nhập mới và xác nhận không khớp.' },
          { status: 400 }
        );
      }
      if (cleanCurrent === cleanNew) {
        return NextResponse.json(
          { error: 'Mã đăng nhập mới phải khác mã hiện tại.' },
          { status: 400 }
        );
      }

      const verifiedUser = await userRepo.verifyStudentLoginCode(user._id.toString(), cleanCurrent);
      if (!verifiedUser) {
        return NextResponse.json(
          { error: 'Mã đăng nhập hiện tại không chính xác.' },
          { status: 400 }
        );
      }

      await userRepo.updateLoginCode(user._id.toString(), cleanNew);

      return NextResponse.json({
        success: true,
        credentialType: 'login-code',
        message: 'Đổi mã đăng nhập thành công.'
      });
    }

    // Standard password update flow
    if (!currentPassword || typeof currentPassword !== 'string') {
      return NextResponse.json(
        { error: 'Current password is required.' },
        { status: 400 }
      );
    }

    if (!newPassword || typeof newPassword !== 'string') {
      return NextResponse.json(
        { error: 'New password is required.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: 'New password and confirmation do not match.' },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: 'New password cannot be the same as your current password.' },
        { status: 400 }
      );
    }

    if (!user.passwordHash) {
      return NextResponse.json(
        { error: 'This account does not have a local password set.' },
        { status: 400 }
      );
    }

    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isCurrentPasswordValid) {
      return NextResponse.json(
        { error: 'Current password is incorrect.' },
        { status: 400 }
      );
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    await userRepo.updatePassword(user._id.toString(), newPasswordHash);

    return NextResponse.json({
      success: true,
      credentialType: 'password',
      message: 'Password changed successfully.'
    });
  } catch (error: any) {
    console.error('Failed to change credentials:', error);
    return NextResponse.json(
      { error: error?.message || 'Internal server error while changing credentials.' },
      { status: 500 }
    );
  }
}
