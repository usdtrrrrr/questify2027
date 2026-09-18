import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';
import { validateAndFormatQuestion } from '@/lib/validation/question';

export async function POST(req: Request) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const userId = auth.user.id;

  try {
    const { questions, targetLevelId } = await req.json();

    if (!Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json({ error: 'No questions provided for upload.' }, { status: 400 });
    }

    const defaultTarget = (targetLevelId || 'level1_gm_1').trim();
    const validatedPayloads: any[] = [];
    const skippedErrors: { index: number; question_text: string; error: string }[] = [];

    for (let i = 0; i < questions.length; i++) {
      const rawQ = questions[i];
      const validation = validateAndFormatQuestion(rawQ);

      if (validation.error || !validation.payload) {
        skippedErrors.push({
          index: i + 1,
          question_text: rawQ.question_text || `Question #${i + 1}`,
          error: validation.error || 'Invalid question format'
        });
      } else {
        validatedPayloads.push({
          ...validation.payload,
          difficulty: rawQ.difficulty || 'medium',
          tags: Array.isArray(rawQ.tags) ? rawQ.tags : [],
          createdBy: userId
        });
      }
    }

    if (validatedPayloads.length === 0) {
      return NextResponse.json({
        error: 'None of the provided questions passed validation.',
        skippedErrors
      }, { status: 400 });
    }

    // Bulk insert into DB
    const insertResult = await repository.bulkCreateQuestionsForTest(defaultTarget, validatedPayloads, userId);

    return NextResponse.json({
      success: true,
      message: `Successfully imported ${insertResult.count} questions into the question bank.`,
      count: insertResult.count,
      skippedCount: skippedErrors.length,
      skippedErrors: skippedErrors.length > 0 ? skippedErrors : undefined
    });
  } catch (error: any) {
    console.error('Error smart-uploading questions into admin question bank:', error);
    return NextResponse.json({ error: error?.message || 'Internal Server Error' }, { status: 500 });
  }
}
