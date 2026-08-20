import { NextResponse } from 'next/server';
import { gradeAnswers } from '@/lib/grading';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';

export async function POST(req: Request) {
  try {
    const { levelId, answers } = await req.json();
    
    if (!levelId || !answers) {
      return NextResponse.json(
        { success: false, error: 'Missing levelId or answers payload' },
        { status: 400 }
      );
    }
    
    const result = await gradeAnswers(levelId, answers);

    // Persist to MongoDB if user is logged in
    const session = await getServerSession(authOptions);
    if (session?.user) {
      const client = await clientPromise;
      const db = client.db();
      
      const resultDoc = {
        userId: (session.user as any).id || session.user.email || null,
        levelId,
        totalScore: result.totalScore,
        maxPossibleScore: result.maxPossibleScore,
        categoryScores: result.categoryScores,
        questionResults: result.questionResults,
        submittedAt: new Date()
      };
      
      await db.collection('results').insertOne(resultDoc);
    }

    return NextResponse.json({
      success: true,
      ...result
    });
  } catch (err: any) {
    console.error('Grading error:', err);
    
    if (err instanceof Error && err.message.startsWith('No questions found for level')) {
      return NextResponse.json(
        { success: false, error: err.message },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Failed to process submission' },
      { status: 500 }
    );
  }
}
