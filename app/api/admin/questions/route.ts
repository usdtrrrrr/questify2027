import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';

export async function GET(req: Request) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const levelId = searchParams.get('levelId') || '';
  const type = searchParams.get('type') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '10');

  try {
    const result = await repository.listQuestionsAdmin({ search, levelId, type }, page, limit);
    return NextResponse.json(result);
  } catch (err) {
    console.error('Questions GET Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
