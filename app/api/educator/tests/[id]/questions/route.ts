import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { validateAndFormatQuestion } from '@/lib/validation/question';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  const userRole = auth.user.role;
  const userId = auth.user.id;

  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();

    let test: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      try {
        test = await db.collection('tests').findOne({ _id: new ObjectId(id) });
      } catch (e) {}
    }
    if (!test) {
      test = await db.collection('tests').findOne({ id: id });
    }

    if (!test) {
      return NextResponse.json({ error: 'Test not found.' }, { status: 404 });
    }

    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json({ error: 'Forbidden. You can only add questions to your own tests.' }, { status: 403 });
    }

    const body = await req.json();
    const validation = validateAndFormatQuestion(body);
    if (validation.error || !validation.payload) {
      return NextResponse.json({ error: validation.error || 'Invalid question data.' }, { status: 400 });
    }

    const newQuestionId = `Q_${Date.now()}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const newQuestion: any = {
      ...validation.payload,
      id: newQuestionId,
      levelId: test.id,
      category: validation.payload.category || test.category || 'General',
      createdBy: userId,
      createdAt: new Date()
    };

    const result = await db.collection('questions').insertOne(newQuestion);

    return NextResponse.json({
      success: true,
      question: {
        _id: result.insertedId.toString(),
        ...newQuestion
      }
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating question in educator test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

