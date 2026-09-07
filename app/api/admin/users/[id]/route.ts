import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const currentUserId = auth.user.id;
  const { id } = await params;

  try {
    const body = await req.json();
    const { role, status } = body;

    if (!role && !status) {
      return NextResponse.json({ error: 'No update payload provided (role or status required)' }, { status: 400 });
    }

    if (role) {
      if (!['admin', 'educator', 'user'].includes(role)) {
        return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
      }
      await repository.updateUserRole(id, role);
    }

    if (status) {
      if (!['active', 'suspended', 'inactive'].includes(status)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
      }
      if (id === currentUserId && status !== 'active') {
        return NextResponse.json({ error: 'Cannot suspend or deactivate your own admin account' }, { status: 400 });
      }
      await repository.updateUserStatus(id, status);
    }

    return NextResponse.json({ success: true, role, status });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const currentUserId = auth.user.id;
  const { id } = await params;

  if (id === currentUserId) {
    return NextResponse.json({ error: 'Cannot delete your own admin account' }, { status: 400 });
  }

  try {
    const success = await repository.deleteUser(id);
    if (!success) {
      return NextResponse.json({ error: 'User not found or already deleted' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
