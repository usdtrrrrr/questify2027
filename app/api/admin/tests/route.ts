import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';

export async function GET(req: Request) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const tests = await repository.listTests();

  return NextResponse.json({ tests });
}

export async function POST(req: Request) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const {
      title,
      description,
      category,
      testCategory,
      tags,
      difficulty,
      duration,
      passing_threshold,
      is_published,
      visibility,
      accessCodes,
      allowedUsers,
      allowedModes
    } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
    }

    let validModes: string[] = ['test'];
    if (allowedModes !== undefined) {
      if (!Array.isArray(allowedModes) || allowedModes.length === 0 || !allowedModes.every((m: any) => m === 'train' || m === 'test' || m === 'perfect')) {
        return NextResponse.json({ error: "At least one mode ('train', 'test' or 'perfect') must be selected." }, { status: 400 });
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

    // Validate visibility: default to 'private', only allow 'public', 'private', 'code'
    let cleanVisibility: 'public' | 'private' | 'code' = 'private';
    if (visibility === 'public' || visibility === 'private' || visibility === 'code') {
      cleanVisibility = visibility;
    }

    // Validate and normalize accessCodes array
    let cleanAccessCodes: Array<{ code: string; name: string; expiresAt?: Date | null }> = [];
    if (Array.isArray(accessCodes)) {
      cleanAccessCodes = accessCodes
        .map((item: any) => {
          let expiresAtDate: Date | null = null;
          if (item.expiresAt) {
            const parsed = new Date(item.expiresAt);
            if (!isNaN(parsed.getTime())) {
              expiresAtDate = parsed;
            }
          }
          return {
            code: String(item.code || '').trim(),
            name: String(item.name || '').trim(),
            expiresAt: expiresAtDate
          };
        })
        .filter((item: any) => item.code.length > 0);
    }

    const cleanSingleCode = typeof body.accessCode === "string" ? body.accessCode.trim().toUpperCase() : "";
    if (cleanSingleCode && !cleanAccessCodes.some(ac => ac.code.toUpperCase() === cleanSingleCode)) {
      cleanAccessCodes.push({ code: cleanSingleCode, name: "Default Access Code" });
    }

    // Check if any provided access code conflicts with another test
    for (const ac of cleanAccessCodes) {
      if (ac.code) {
        const conflict = await repository.findConflictingTestByAccessCode(ac.code);
        if (conflict) {
          return NextResponse.json({
            error: "Passcode đã được dùng, chọn mã khác"
          }, { status: 400 });
        }
      }
    }

    const cleanTitle = title.trim();
    const testId = 'test_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);

    const newTest = await repository.createTest({
      id: testId,
      title: cleanTitle,
      description: description ? description.trim() : '',
      category: category ? category.trim() : 'General',
      testCategory: typeof testCategory === 'string' ? testCategory.trim() : '',
      tags: cleanTags,
      difficulty: difficulty || 'Medium',
      duration: duration ? duration.trim() : '40m',
      passing_threshold: Number(passing_threshold) || 75,
      is_published: !!is_published,
      visibility: cleanVisibility,
      accessCodes: cleanAccessCodes,
      allowedUsers: Array.isArray(allowedUsers) ? allowedUsers : [],
      allowedModes: validModes,
      createdBy: auth.user.id
    });

    return NextResponse.json({ success: true, test: newTest }, { status: 201 });
  } catch (error) {
    console.error('Error creating admin test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
