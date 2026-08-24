import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { validateAndFormatQuestion } from '@/lib/validation/question';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();
    
    let question: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      try {
        question = await db.collection('questions').findOne({ _id: new ObjectId(id) });
      } catch (e) {}
    }
    if (!question) {
      question = await db.collection('questions').findOne({ id: id });
    }
    if (!question) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    
    // map text if question_text is used, etc.
    const safeQuestion = {
      _id: question._id.toString(),
      id: question.id,
      question_text: question.question_text || question.text || '',
      category: question.category || '',
      points: question.points || 1,
      explanation: question.explanation || '',
      image_url: question.image_url || '',
      required: !!question.required,
      question_type: question.question_type || question.type || 'multiple_choice',
      levelId: question.levelId || 'None',
      options: Array.isArray(question.options) ? question.options : [],
      correct_answer: Array.isArray(question.correct_answer) ? question.correct_answer : (question.correct_answer ? [question.correct_answer] : []),
      statements: Array.isArray(question.statements) ? question.statements : [],
      zones: Array.isArray(question.zones) ? question.zones : []
    };
    
    return NextResponse.json({ question: safeQuestion });
  } catch (error) {
    console.error("GET ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const { id } = await params;
  const body = await req.json();

  try {
    const client = await clientPromise;
    const db = client.db();
    
    const validation = validateAndFormatQuestion(body);
    if (validation.error || !validation.payload) {
      return NextResponse.json(
        { error: validation.error || 'Invalid question data.' },
        { status: 400 }
      );
    }

    const updateData: any = {
      ...validation.payload
    };

    let query: any;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: new ObjectId(id) };
    } else {
      query = { id: id };
    }
    
    await db.collection('questions').updateOne(
      query,
      { $set: updateData }
    );
    
    return NextResponse.json({ success: true, updatedFields: updateData });
  } catch (error) {
    console.error("PATCH ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();
    
    let query: any;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: new ObjectId(id) };
    } else {
      query = { id: id };
    }

    await db.collection('questions').deleteOne(query);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

