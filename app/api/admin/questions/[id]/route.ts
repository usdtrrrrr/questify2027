import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();
    
    const question = await db.collection('questions').findOne({ _id: new ObjectId(id) });
    if (!question) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    
    // map text if question_text is used, etc.
    const safeQuestion = {
      _id: question._id.toString(),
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
    };
    
    return NextResponse.json({ question: safeQuestion });
  } catch (error) {
    console.error("GET ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { id } = await params;
  const body = await req.json();

  try {
    const client = await clientPromise;
    const db = client.db();
    
    const updateData: any = {
      question_text: body.question_text,
      text: body.question_text, // keep text in sync if other parts of the app rely on it
      category: body.category,
      points: Number(body.points) || 1,
      explanation: body.explanation || '',
      image_url: body.image_url || '',
      required: !!body.required
    };

    if (body.options) {
      updateData.options = body.options;
    }
    
    if (body.correct_answer) {
      const correctAnswers = Array.isArray(body.correct_answer) ? body.correct_answer : [body.correct_answer];
      const opts = body.options || [];
      
      // Validate that all correct answers are present in the options list
      const invalidAnswers = correctAnswers.filter((ans: string) => !opts.includes(ans));
      if (invalidAnswers.length > 0) {
        return NextResponse.json(
          { error: `Correct answer(s) [${invalidAnswers.join(', ')}] are not in the options list.` },
          { status: 400 }
        );
      }
      
      updateData.correct_answer = body.correct_answer;
    }
    
    await db.collection('questions').updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );
    
    return NextResponse.json({ success: true, updatedFields: updateData });
  } catch (error) {
    console.error("PATCH ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();
    
    await db.collection('questions').deleteOne({ _id: new ObjectId(id) });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
