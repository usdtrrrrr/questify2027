import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';
import { slugify } from '@/lib/slugify';

export async function POST(req: Request) {
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  const userId = auth.user.id;

  try {
    const body = await req.json();
    const { title, description, category, difficulty, duration, passing_threshold, allowedUsers } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
    }

    const cleanTitle = title.trim();
    const baseSlug = slugify(cleanTitle)
      .replace(/_\d{10,}$/, '') // strip any pre-existing timestamp from title
      .slice(0, 30)
      .replace(/_+$/, '') || 'test';
    const levelId = `custom_${baseSlug}_${Date.now()}`;

    const newTest = await repository.createTest({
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
      allowedUsers: Array.isArray(allowedUsers) ? allowedUsers : [],
      createdBy: userId
    });

    return NextResponse.json({
      success: true,
      test: newTest
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating educator test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
