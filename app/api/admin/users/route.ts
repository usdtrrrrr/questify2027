import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import clientPromise from '@/lib/mongodb';

export async function GET(req: Request) {
  const auth = await requireAuth(['admin']);
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '10');
  const skip = (page - 1) * limit;

  const client = await clientPromise;
  const db = client.db();

  const query = search ? { email: { $regex: search, $options: 'i' } } : {};

  const [users, total] = await Promise.all([
    db.collection('users')
      .find(query, { projection: { passwordHash: 0, password: 0 } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    db.collection('users').countDocuments(query)
  ]);

  const safeUsers = users.map(u => ({
    _id: u._id.toString(),
    email: u.email,
    role: u.role,
    createdAt: u.createdAt
  }));

  return NextResponse.json({ users: safeUsers, total, pages: Math.ceil(total / limit) || 1 });
}
