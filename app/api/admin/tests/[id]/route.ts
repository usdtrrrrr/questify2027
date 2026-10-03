import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const { id } = await params;

  try {
    const test = await repository.getTestById(id);
    if (!test) {
      return NextResponse.json({ error: 'Test not found' }, { status: 404 });
    }
    return NextResponse.json({ test });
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

  const updateFields: any = {};

  if (body.is_published !== undefined) {
    updateFields.is_published = !!body.is_published;
  }

  if (body.testCategory !== undefined) {
    updateFields.testCategory = typeof body.testCategory === 'string' ? body.testCategory.trim() : '';
  }

  if (body.tags !== undefined) {
    if (Array.isArray(body.tags)) {
      updateFields.tags = body.tags
        .filter((t: any) => typeof t === 'string' && t.trim().length > 0)
        .map((t: string) => t.trim());
    } else {
      updateFields.tags = [];
    }
  }

  if (body.allowedModes !== undefined) {
    if (!Array.isArray(body.allowedModes) || body.allowedModes.length === 0 || !body.allowedModes.every((m: any) => m === 'train' || m === 'test' || m === 'perfect')) {
      return NextResponse.json({ error: 'allowedModes must be a non-empty array containing only "train", "test" and/or "perfect"' }, { status: 400 });
    }
    updateFields.allowedModes = Array.from(new Set(body.allowedModes));
  }

  if (body.accessCode !== undefined) {
    const cleanAccessCode = typeof body.accessCode === "string" ? body.accessCode.trim().toUpperCase() : "";
    if (cleanAccessCode) {
      const conflict = await repository.findConflictingTestByAccessCode(cleanAccessCode, id);
      if (conflict) {
        return NextResponse.json({ error: "Passcode đã được dùng, chọn mã khác" }, { status: 400 });
      }
    }
    updateFields.accessCode = cleanAccessCode;
    updateFields.accessCodes = cleanAccessCode ? [{ code: cleanAccessCode, name: "Default Access Code", createdAt: new Date() }] : [];
    updateFields.visibility = cleanAccessCode ? "code" : "public";
    updateFields.isPublic = !cleanAccessCode;
  }

  try {
    const success = await repository.updateTest(id, updateFields);
    if (!success) {
      return NextResponse.json({ error: 'Test not found or no changes made' }, { status: 404 });
    }
    return NextResponse.json({ success: true, ...updateFields });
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
    await repository.deleteTest(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
