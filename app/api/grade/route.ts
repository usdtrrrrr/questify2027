import { NextResponse } from 'next/server';
import { gradeAnswers } from '@/lib/grading';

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
