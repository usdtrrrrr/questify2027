import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const userRole = (session?.user as any)?.role;
  const userId = (session?.user as any)?.id;

  if (!session?.user || (userRole !== 'educator' && userRole !== 'admin')) {
    return NextResponse.json({ error: 'Unauthorized. Educator or Admin role required.' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();

    let test: any = null;
    if (ObjectId.isValid(id)) {
      test = await db.collection('tests').findOne({ _id: new ObjectId(id) });
    }
    if (!test) {
      test = await db.collection('tests').findOne({ id: id });
    }

    if (!test) {
      return NextResponse.json({ error: 'Test not found.' }, { status: 404 });
    }

    // Role-based authorization: educators can only access their own tests; admins can access any
    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json({ error: 'Forbidden. You can only view and manage your own tests.' }, { status: 403 });
    }

    // Fetch questions associated with this test's levelId
    const questions = await db.collection('questions')
      .find({ levelId: test.id })
      .sort({ _id: 1 })
      .toArray();

    const safeQuestions = questions.map(q => ({
      _id: q._id.toString(),
      id: q.id,
      question_text: q.question_text || q.text || 'Untitled Question',
      question_type: q.question_type || q.type || 'single_choice',
      category: q.category || 'General',
      points: q.points || 1,
      explanation: q.explanation || '',
      image_url: q.image_url || '',
      required: !!q.required,
      levelId: q.levelId,
      options: Array.isArray(q.options) ? q.options : [],
      correct_answer: Array.isArray(q.correct_answer) ? q.correct_answer : (q.correct_answer ? [q.correct_answer] : []),
      statements: Array.isArray(q.statements) ? q.statements : [],
      zones: Array.isArray(q.zones) ? q.zones : []
    }));

    return NextResponse.json({
      test: {
        _id: test._id.toString(),
        id: test.id,
        title: test.title,
        description: test.description || '',
        category: test.category || 'General',
        difficulty: test.difficulty || 'Medium',
        duration: test.duration || '40m',
        passing_threshold: test.passing_threshold ?? 75,
        is_published: !!test.is_published,
        createdBy: test.createdBy,
        createdAt: test.createdAt
      },
      questions: safeQuestions
    });
  } catch (error) {
    console.error('Error fetching test for educator:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const userRole = (session?.user as any)?.role;
  const userId = (session?.user as any)?.id;

  if (!session?.user || (userRole !== 'educator' && userRole !== 'admin')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();

    let test: any = null;
    if (ObjectId.isValid(id)) {
      test = await db.collection('tests').findOne({ _id: new ObjectId(id) });
    }
    if (!test) {
      test = await db.collection('tests').findOne({ id: id });
    }

    if (!test) {
      return NextResponse.json({ error: 'Test not found.' }, { status: 404 });
    }

    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json({ error: 'Forbidden. You can only edit your own tests.' }, { status: 403 });
    }

    const body = await req.json();
    const updateFields: any = {};

    if (body.title !== undefined) updateFields.title = body.title.trim();
    if (body.description !== undefined) updateFields.description = body.description.trim();
    if (body.category !== undefined) updateFields.category = body.category.trim();
    if (body.difficulty !== undefined) updateFields.difficulty = body.difficulty;
    if (body.duration !== undefined) updateFields.duration = body.duration;
    if (body.passing_threshold !== undefined) updateFields.passing_threshold = Number(body.passing_threshold);
    if (body.is_published !== undefined) updateFields.is_published = !!body.is_published;

    await db.collection('tests').updateOne(
      { _id: test._id },
      { $set: updateFields }
    );

    return NextResponse.json({ success: true, updated: updateFields });
  } catch (error) {
    console.error('Error updating educator test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
