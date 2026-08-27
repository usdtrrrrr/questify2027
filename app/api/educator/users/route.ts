import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';

export async function GET(req: Request) {
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);

  try {
    const result = await repository.listUsers({ search }, page, limit);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching users for educator:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
