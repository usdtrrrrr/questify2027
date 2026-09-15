import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';
import { slugify } from '@/lib/slugify';

export async function GET(req: Request) {
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  const userId = auth.user.id;
  const userRole = auth.user.role;

  try {
    const { searchParams } = new URL(req.url);
    const showAll = searchParams.get('all') === 'true' && userRole === 'admin';
    
    // By default, educators see their own tests; admins can see all or their own
    const tests = await repository.listTests(showAll ? undefined : { createdBy: userId });

    return NextResponse.json({ tests });
  } catch (error) {
    console.error('Error fetching educator tests:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  const userId = auth.user.id;

  try {
    const body = await req.json();
    const { title, description, category, tags, difficulty, duration, passing_threshold, allowedUsers, allowedModes } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
    }

    let validModes: string[] = ['test'];
    if (allowedModes !== undefined) {
      if (!Array.isArray(allowedModes) || allowedModes.length === 0 || !allowedModes.every((m: any) => m === 'train' || m === 'test')) {
        return NextResponse.json({ error: "At least one mode ('train' or 'test') must be selected." }, { status: 400 });
      }
      validModes = Array.from(new Set(allowedModes));
    }

    let cleanTags: string[] = [];
    if (tags !== undefined) {
      if (Array.isArray(tags)) {
        cleanTags = tags
          .filter((t: any) => typeof t === 'string' && t.trim().length > 0)
          .map((t: string) => t.trim());
      }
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
      tags: cleanTags,
      difficulty: difficulty || 'Medium',
      duration: duration ? duration.trim() : '40m',
      passing_threshold: Number(passing_threshold) || 75,
      image_url: '',
      certificate_enabled: true,
      is_published: false,
      allowedUsers: Array.isArray(allowedUsers) ? allowedUsers : [],
      allowedModes: validModes,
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
