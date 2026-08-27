import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { slugify } from '@/lib/slugify';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  const userRole = auth.user.role;
  const userId = auth.user.id;

  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();

    let sourceTest: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      try {
        sourceTest = await db.collection('tests').findOne({ _id: new ObjectId(id) });
      } catch (e) {}
    }
    if (!sourceTest) {
      sourceTest = await db.collection('tests').findOne({ id: id });
    }

    if (!sourceTest) {
      return NextResponse.json({ error: 'Source test not found.' }, { status: 404 });
    }

    if (userRole !== 'admin' && sourceTest.createdBy !== userId) {
      return NextResponse.json({ error: 'Forbidden. You can only duplicate tests you have access to.' }, { status: 403 });
    }

    const newTitle = `${sourceTest.title || 'Test'} (Copy)`;
    const baseSlug = slugify(newTitle)
      .replace(/_\d{10,}$/, '')
      .slice(0, 30)
      .replace(/_+$/, '') || 'test_copy';
    const newLevelId = `custom_${baseSlug}_${Date.now()}`;

    const newTestDoc = {
      id: newLevelId,
      title: newTitle,
      description: sourceTest.description || '',
      category: sourceTest.category || 'General',
      difficulty: sourceTest.difficulty || 'Medium',
      duration: sourceTest.duration || '40m',
      passing_threshold: sourceTest.passing_threshold ?? 75,
      image_url: sourceTest.image_url || '',
      certificate_enabled: sourceTest.certificate_enabled ?? true,
      is_published: false, // default new copy to draft
      allowedUsers: Array.isArray(sourceTest.allowedUsers) ? sourceTest.allowedUsers : [],
      allowedModes: Array.isArray(sourceTest.allowedModes) ? sourceTest.allowedModes : ['test'],
      createdBy: userId,
      createdAt: new Date()
    };

    const insertResult = await db.collection('tests').insertOne(newTestDoc);

    // Duplicate questions
    const sourceQuestions = await db.collection('questions')
      .find({ levelId: sourceTest.id })
      .toArray();

    if (sourceQuestions.length > 0) {
      const clonedQuestions = sourceQuestions.map((q, idx) => {
        const { _id, ...rest } = q;
        return {
          ...rest,
          id: `${newLevelId}_q${idx + 1}_${Date.now()}`,
          levelId: newLevelId,
          createdAt: new Date()
        };
      });
      await db.collection('questions').insertMany(clonedQuestions);
    }

    return NextResponse.json({
      success: true,
      test: {
        _id: insertResult.insertedId.toString(),
        ...newTestDoc,
        questionCount: sourceQuestions.length,
        submissionCount: 0
      }
    }, { status: 201 });
  } catch (error) {
    console.error('Error duplicating test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
