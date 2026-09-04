// app/api/profile/password/route.ts — API route for authenticated user password updates
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { connectToDatabase } from '@/lib/repository/db';
import { ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Unauthorized. Please sign in to update your password.' },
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
    const { currentPassword, newPassword, confirmPassword } = body || {};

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

    const { db } = await connectToDatabase();

    // Query user document including passwordHash
    let user = null;
    if (userId && /^[0-9a-fA-F]{24}$/.test(userId)) {
      user = await db.collection('users').findOne({ _id: new ObjectId(userId) });
    }
    if (!user && userId) {
      user = await db.collection('users').findOne({ id: userId });
    }
    if (!user && userEmail) {
      user = await db.collection('users').findOne({
        email: { $regex: `^${userEmail}$`, $options: 'i' }
      });
    }

    if (!user) {
      return NextResponse.json(
        { error: 'User record not found.' },
        { status: 404 }
      );
    }

    if (!user.passwordHash) {
      return NextResponse.json(
        { error: 'This account does not have a local password set.' },
        { status: 400 }
      );
    }

    // Verify current password via bcrypt.compare
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isCurrentPasswordValid) {
      return NextResponse.json(
        { error: 'Current password is incorrect.' },
        { status: 400 }
      );
    }

    // Hash the new password with bcrypt
    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    // Update passwordHash in database
    await db.collection('users').updateOne(
      { _id: user._id },
      {
        $set: {
          passwordHash: newPasswordHash,
          updatedAt: new Date()
        }
      }
    );

    return NextResponse.json({
      success: true,
      message: 'Password changed successfully.'
    });
  } catch (error: any) {
    console.error('Failed to change password:', error);
    return NextResponse.json(
      { error: error?.message || 'Internal server error while changing password.' },
      { status: 500 }
    );
  }
}
