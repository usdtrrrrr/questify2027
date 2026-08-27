import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';

export async function GET(req: Request) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const role = searchParams.get('role') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '10');

  const result = await repository.listUsers({ search, role }, page, limit);

  return NextResponse.json(result);
}
