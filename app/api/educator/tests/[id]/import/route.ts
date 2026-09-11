import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { testRepo } from '@/lib/repository';
import { connectToDatabase } from '@/lib/repository/db';

export interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  try {
    // 1. Authentication & Authorization: Only educator or admin allowed
    const auth = await requireAuth(['educator', 'admin'], req);
    if ('error' in auth) {
      return NextResponse.json(
        { error: 'Unauthorized. Educator or Admin role required.' },
        { status: 401 }
      );
    }

    const { user } = auth;
    const userRole = user.role;
    const userId = user.id;

    const { id } = await params;
    if (!id || typeof id !== 'string') {
      return NextResponse.json(
        { error: 'Bad Request: Invalid or missing test ID.' },
        { status: 400 }
      );
    }

    // 2. Parse & Validate Payload
    let body: any;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'Bad Request: Invalid JSON payload.' },
        { status: 400 }
      );
    }

    if (
      !body ||
      !Array.isArray(body.questionIds) ||
      body.questionIds.length === 0 ||
      !body.questionIds.every((qId: unknown) => typeof qId === 'string' && qId.trim().length > 0)
    ) {
      return NextResponse.json(
        { error: 'Bad Request: questionIds must be a non-empty array of valid string IDs.' },
        { status: 400 }
      );
    }

    const incomingQuestionIds: string[] = body.questionIds.map((qId: string) => qId.trim());

    // 3. Database Update: Find Test by params.id
    const test = await testRepo.findRawById(id);
    if (!test) {
      return NextResponse.json(
        { error: 'Test not found.' },
        { status: 404 }
      );
    }

    // Role-based access: Educators can only import questions into their own tests; Admins can manage any
    if (userRole !== 'admin' && test.createdBy && test.createdBy !== userId) {
      return NextResponse.json(
        { error: 'Forbidden. You can only manage questions for your own tests.' },
        { status: 403 }
      );
    }

    // De-duplicate question IDs using Set to prevent adding duplicate questions
    const existingQuestionIds: string[] = Array.isArray(test.questionIds) ? test.questionIds : [];
    const questionIdSet = new Set<string>(existingQuestionIds);
    let addedCount = 0;

    for (const qId of incomingQuestionIds) {
      if (!questionIdSet.has(qId)) {
        questionIdSet.add(qId);
        addedCount++;
      }
    }

    const updatedQuestionIds = Array.from(questionIdSet);

    const { db } = await connectToDatabase();
    await db.collection('tests').updateOne(
      { _id: test._id },
      {
        $set: {
          questionIds: updatedQuestionIds,
          updatedAt: new Date()
        }
      }
    );

    // 4. Response: 200 OK with success message
    return NextResponse.json({
      success: true,
      message: 'Questions imported successfully',
      importedCount: addedCount,
      totalQuestions: updatedQuestionIds.length
    }, { status: 200 });

  } catch (error) {
    console.error('Error importing questions into test:', error);
    return NextResponse.json(
      {
        error: 'Internal Server Error',
        details: error instanceof Error ? error.message : 'Unknown error occurred while importing questions.'
      },
      { status: 500 }
    );
  }
}
