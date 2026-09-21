import { NextRequest, NextResponse } from 'next/server';
import { questionBankRepo } from '@/lib/repository';
import { connectToDatabase } from '@/lib/repository/db';
import { requireAuth } from '@/lib/auth-guard';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ testId: string }> }
) {
  const auth = await requireAuth(['admin'], _req);
  if ('error' in auth) return auth.error;

  try {
    const { testId } = await params;

    // 1. Fetch via questionBankRepo
    const questions = await questionBankRepo.getQuestionsByTest(testId);
    const resultCount = questions ? questions.length : 0;
    const sampleIds = (questions || []).slice(0, 3).map((q: any) => q.id || q._id?.toString() || '');

    // 2. Direct query via connectToDatabase()
    const { db } = await connectToDatabase();
    const rawDocs = await db
      .collection('questions')
      .find({
        $or: [{ testId }, { levelId: testId }]
      })
      .limit(5)
      .toArray();

    const rawQuestionsInDbForThisTestId = rawDocs.map((doc: any) => ({
      id: doc.id !== undefined ? doc.id : (doc._id ? String(doc._id) : null),
      testId: doc.testId ?? null,
      levelId: doc.levelId ?? null,
      question_text: doc.question_text ?? doc.text ?? null
    }));

    return NextResponse.json({
      testId,
      resultCount,
      sampleIds,
      rawQuestionsInDbForThisTestId
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        error: error.message || 'Internal Server Error'
      },
      { status: 500 }
    );
  }
}
