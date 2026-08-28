import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';
import { repository } from '@/lib/repository';

export async function POST(req: Request) {
  try {
    const { levelId, mode } = await req.json();

    if (!levelId || !mode) {
      return NextResponse.json(
        { success: false, error: 'Missing levelId or mode in request payload' },
        { status: 400 }
      );
    }

    if (mode !== 'train' && mode !== 'test') {
      return NextResponse.json(
        { success: false, error: "Invalid mode. Allowed values are 'train' or 'test'" },
        { status: 400 }
      );
    }

    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id || null;
    const userEmail = session?.user?.email || null;
    const userRole = (session?.user as any)?.role;

    // Check if test exists
    const test = await repository.getTestById(levelId);
    if (!test) {
      return NextResponse.json(
        { success: false, error: `Quest '${levelId}' not found` },
        { status: 404 }
      );
    }

    // Check access restrictions if configured
    if (Array.isArray(test.allowedUsers) && test.allowedUsers.length > 0) {
      const isAllowed =
        userRole === 'admin' ||
        (userId && test.allowedUsers.some((u: any) => String(u) === String(userId))) ||
        (userEmail && test.allowedUsers.some((u: any) => String(u).toLowerCase() === String(userEmail).toLowerCase())) ||
        (userId && test.createdBy && String(test.createdBy) === String(userId)) ||
        (userEmail && test.creatorEmail && String(test.creatorEmail).toLowerCase() === String(userEmail).toLowerCase());

      if (!isAllowed) {
        return NextResponse.json(
          { success: false, error: 'Access Restricted: You do not have permission to access this quest.' },
          { status: 403 }
        );
      }
    }

    // Validate that the requested mode is permitted for this test
    const allowedModes = (Array.isArray(test.allowedModes) && test.allowedModes.length > 0)
      ? test.allowedModes
      : ['test', 'train'];

    if (!allowedModes.includes(mode)) {
      return NextResponse.json(
        { success: false, error: `Mode '${mode}' is not enabled for this quest.` },
        { status: 403 }
      );
    }

    // Record server-side attempt
    const client = await clientPromise;
    const db = client.db();

    const attemptDoc = {
      userId: userId || userEmail || 'anonymous',
      levelId,
      mode,
      startedAt: new Date()
    };

    const insertResult = await db.collection('attempts').insertOne(attemptDoc);

    return NextResponse.json({
      success: true,
      attemptId: insertResult.insertedId.toString(),
      levelId,
      mode
    });
  } catch (err: any) {
    console.error('Error starting quest attempt:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to start quest attempt' },
      { status: 500 }
    );
  }
}
