import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const client = await clientPromise;
  const db = client.db();

  const tests = await db.collection('tests').find().sort({ _id: -1 }).toArray();

  const qCounts = await db.collection('questions').aggregate([
    { $group: { _id: "$levelId", count: { $sum: 1 } } }
  ]).toArray();
  const qCountMap = qCounts.reduce((acc, curr) => {
    acc[curr._id] = curr.count;
    return acc;
  }, {} as Record<string, number>);

  const userIds = [...new Set(tests.map(t => t.createdBy).filter(Boolean))];
  const objectIds = userIds.map(id => {
    try { return new ObjectId(id); } catch(e) { return null; }
  }).filter(Boolean) as ObjectId[];
  
  const users = await db.collection('users').find({ _id: { $in: objectIds } }).toArray();
  const userMap = users.reduce((acc, curr) => {
    acc[curr._id.toString()] = curr.email;
    return acc;
  }, {} as Record<string, string>);

  const enrichedTests = tests.map(t => ({
    _id: t._id.toString(),
    id: t.id,
    title: t.title,
    difficulty: t.difficulty,
    is_published: !!t.is_published,
    questionCount: qCountMap[t.id] || 0,
    creatorEmail: t.createdBy ? (userMap[t.createdBy] || 'Unknown User') : 'System'
  }));

  return NextResponse.json({ tests: enrichedTests });
}
