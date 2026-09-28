import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { GoogleGenAI } from '@google/genai';

export async function POST(req: Request) {
  // Only authenticated educators or admins can generate explanations
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const {
      question_text,
      question_type = 'single_choice',
      options = [],
      correct_answer = [],
      statements = [],
      matching_pairs = [],
      zones = [],
      classification_items = [],
      locale = 'en'
    } = body;

    if (!question_text || typeof question_text !== 'string' || !question_text.trim()) {
      return NextResponse.json(
        { error: 'Question text is required to generate an explanation.' },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'Gemini API key is not configured on the server.' },
        { status: 503 }
      );
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    // Format human-readable correct answer info depending on question type
    let correctAnswerSummary = '';

    if (question_type === 'matching' && Array.isArray(matching_pairs) && matching_pairs.length > 0) {
      correctAnswerSummary = matching_pairs
        .map((p: any, idx: number) => `Pair ${idx + 1}: "${p.sideA || ''}" matches with "${p.sideB || ''}"`)
        .join('\n');
    } else if (
      (question_type === 'multiple_true_false' || question_type === 'matrix_choice') &&
      Array.isArray(statements)
    ) {
      correctAnswerSummary = statements
        .map((stmt: string, idx: number) => {
          const ans = Array.isArray(correct_answer) ? correct_answer[idx] : undefined;
          return `Statement ${idx + 1} ("${stmt}"): Correct evaluation = ${ans ?? 'True/Correct'}`;
        })
        .join('\n');
    } else if (question_type === 'hotspot' && Array.isArray(zones)) {
      const correctZones = zones.filter((z: any) => z.isCorrect);
      correctAnswerSummary =
        correctZones.length > 0
          ? `Correct Zones: ${correctZones.map((z: any) => z.label || `Zone (${z.x}%, ${z.y}%)`).join(', ')}`
          : 'Interactive visual zone';
    } else if (question_type === 'drag_drop_classification' && Array.isArray(classification_items)) {
      correctAnswerSummary = classification_items
        .map((item: any) => `Item "${item.text}" belongs to group/zone: "${item.correct_zone}"`)
        .join('\n');
    } else {
      // single_choice, multiple_choice, ordering
      const correctArr = Array.isArray(correct_answer)
        ? correct_answer
        : typeof correct_answer === 'string'
        ? [correct_answer]
        : [];
      correctAnswerSummary =
        correctArr.length > 0
          ? `Correct Answer(s): ${correctArr.join('; ')}`
          : 'No explicit answer key provided.';
    }

    const optionsSummary =
      Array.isArray(options) && options.length > 0
        ? `Answer Choices Available:\n${options.map((opt: any, i: number) => `${i + 1}. ${typeof opt === 'object' && opt !== null ? (opt.text ?? '') : opt}`).join('\n')}`
        : '';

    const isVietnamese = locale === 'vi' || /[\u00C0-\u024F\u1EA0-\u1EF9]/.test(question_text);

    const languageInstruction = isVietnamese
      ? 'Viết giải thích bằng Tiếng Việt chuẩn mực sư phạm, ngắn gọn, súc tích và dễ hiểu cho học sinh.'
      : 'Write the explanation in clear, concise English with pedagogical tone for students.';

    const prompt = `You are an educational curriculum and assessment expert.
Generate an insightful, concise, and pedagogical explanation for the following quiz/exam question for students to read during practice review or after submitting their test.

[Question Type]: ${question_type}
[Question Prompt]:
${question_text.trim()}

${optionsSummary ? `[Options]:\n${optionsSummary}\n` : ''}
[Correct Answer Key]:
${correctAnswerSummary}

[Instruction]:
1. ${languageInstruction}
2. Explain clearly WHY the correct answer is right based on principles, definitions, or reasoning.
3. If applicable for multiple choice, briefly clarify why the common distractors or other choices are incorrect without being overly verbose.
4. Keep the length between 2 to 4 sentences (or max 1 short paragraph).
5. Do NOT include markdown code blocks, conversational greetings, or preface like "Here is the explanation". Output ONLY the clean explanation text.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt
    });

    const explanation = (response.text || '').trim();

    return NextResponse.json({
      success: true,
      explanation
    });
  } catch (error: any) {
    console.error('Error in /api/ai/generate-explanation:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to generate explanation with AI.' },
      { status: 500 }
    );
  }
}
