import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';

function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove Vietnamese diacritics / accents
    .replace(/\s+/g, '_')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '_');
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userRole = (session?.user as any)?.role;
  const userId = (session?.user as any)?.id;

  if (!session?.user || (userRole !== 'educator' && userRole !== 'admin')) {
    return NextResponse.json({ error: 'Unauthorized. Educator or Admin role required.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { title, description, category, difficulty, duration, passing_threshold } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
    }

    const cleanTitle = title.trim();
    const baseSlug = slugify(cleanTitle)
      .replace(/_\d{10,}$/, '') // strip any pre-existing timestamp from title
      .slice(0, 30)
      .replace(/_+$/, '') || 'test';
    const levelId = `custom_${baseSlug}_${Date.now()}`;

    const newTest = {
      id: levelId,
      title: cleanTitle,
      description: description ? description.trim() : '',
      category: category ? category.trim() : 'General',
      difficulty: difficulty || 'Medium',
      duration: duration ? duration.trim() : '40m',
      passing_threshold: Number(passing_threshold) || 75,
      image_url: '',
      certificate_enabled: true,
      is_published: false,
      createdBy: userId,
      createdAt: new Date()
    };

    const client = await clientPromise;
    const db = client.db();

    const result = await db.collection('tests').insertOne(newTest);

    return NextResponse.json({
      success: true,
      test: {
        _id: result.insertedId.toString(),
        ...newTest
      }
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating educator test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
