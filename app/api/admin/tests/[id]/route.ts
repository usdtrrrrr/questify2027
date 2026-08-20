import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { id } = await params;
  const { is_published } = await req.json();

  try {
    const client = await clientPromise;
    const db = client.db();
    await db.collection('tests').updateOne(
      { _id: new ObjectId(id) },
      { $set: { is_published: !!is_published } }
    );
    return NextResponse.json({ success: true, is_published: !!is_published });
  } catch (error) {
    console.error("PATCH ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();
    
    await db.collection('tests').deleteOne({ _id: new ObjectId(id) });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE ERROR:", error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
