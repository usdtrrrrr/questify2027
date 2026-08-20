import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const levelId = searchParams.get('levelId') || '';
  const type = searchParams.get('type') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '10');
  const skip = (page - 1) * limit;

  const client = await clientPromise;
  const db = client.db();

  const query: any = {};
  const andConditions: any[] = [];

  if (search) {
    andConditions.push({
      $or: [
        { text: { $regex: search, $options: 'i' } },
        { question_text: { $regex: search, $options: 'i' } }
      ]
    });
  }
  if (levelId) {
    andConditions.push({ levelId });
  }
  if (type) {
    andConditions.push({
      $or: [
        { type: type },
        { question_type: type }
      ]
    });
  }

  if (andConditions.length > 0) {
    query.$and = andConditions;
  }

  try {
    const [questions, total, availableLevels, rawTypes1, rawTypes2] = await Promise.all([
      db.collection('questions').find(query).sort({ _id: -1 }).skip(skip).limit(limit).toArray(),
      db.collection('questions').countDocuments(query),
      db.collection('questions').distinct('levelId'),
      db.collection('questions').distinct('type'),
      db.collection('questions').distinct('question_type')
    ]);

    const safeQuestions = questions.map(q => ({
      _id: q._id.toString(),
      text: q.text || q.question_text || 'Untitled Question',
      type: q.type || q.question_type || 'Unknown',
      category: q.category || 'Uncategorized',
      levelId: q.levelId || 'None',
      points: q.points || 1
    }));

    const safeLevels = availableLevels.filter(Boolean);
    const safeTypes = [...new Set([...rawTypes1, ...rawTypes2])].filter(Boolean);
    // Ensure we have at least standard types for the UI dropdown if the DB is mostly empty
    const standardTypes = ['multiple_choice', 'true_false', 'fill_in_the_blank', 'multiple_response', 'matching', 'ordering', 'short_answer'];
    const allTypes = [...new Set([...safeTypes, ...standardTypes])];

    return NextResponse.json({ 
      questions: safeQuestions, 
      total, 
      pages: Math.ceil(total / limit) || 1,
      availableLevels: safeLevels,
      availableTypes: allTypes
    });
  } catch (err) {
    console.error('Questions GET Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
