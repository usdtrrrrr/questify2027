import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id || !id.trim()) {
      return NextResponse.json({ error: 'Result ID is required' }, { status: 400 });
    }

    const cleanId = id.trim();
    const client = await clientPromise;
    const db = client.db();

    let query: any = { _id: cleanId };
    if (ObjectId.isValid(cleanId) && cleanId.length === 24) {
      query = { $or: [{ _id: new ObjectId(cleanId) }, { _id: cleanId }] };
    }

    const resultDoc = await db.collection('results').findOne(query);

    if (!resultDoc) {
      return NextResponse.json({ error: 'Result not found' }, { status: 404 });
    }

    // Check ownership / authorization
    const session = await getServerSession(authOptions);
    const sessionUserId = (session?.user as any)?.id || null;
    const sessionUserEmail = session?.user?.email || null;
    const sessionUserRole = (session?.user as any)?.role || 'user';

    const docUserId = resultDoc.userId;

    const isAnonymousOrGuest =
      docUserId === 'anonymous' ||
      docUserId === 'guest' ||
      docUserId === null ||
      docUserId === undefined;

    const isOwner =
      isAnonymousOrGuest ||
      (sessionUserId && docUserId === sessionUserId) ||
      (sessionUserEmail && docUserId === sessionUserEmail);

    const isAdmin = sessionUserRole === 'admin';

    if (!isOwner && !isAdmin) {
      if (!session?.user) {
        return NextResponse.json(
          { error: 'Unauthorized. Please sign in to view this result.' },
          { status: 401 }
        );
      }
      return NextResponse.json(
        { error: 'Forbidden. You do not have permission to view this result.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      _id: resultDoc._id.toString(),
      totalScore: resultDoc.totalScore ?? 0,
      maxPossibleScore: resultDoc.maxPossibleScore ?? 0,
      categoryScores: resultDoc.categoryScores || [],
      questionResults: resultDoc.questionResults || [],
      levelId: resultDoc.levelId || '',
      submittedAt: resultDoc.submittedAt || null
    });
  } catch (error) {
    console.error('Error in GET /api/results/[id]:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
