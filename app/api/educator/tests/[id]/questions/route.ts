import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const userRole = (session?.user as any)?.role;
  const userId = (session?.user as any)?.id;

  if (!session?.user || (userRole !== 'educator' && userRole !== 'admin')) {
    return NextResponse.json({ error: 'Unauthorized. Educator or Admin role required.' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();

    let test: any = null;
    if (ObjectId.isValid(id)) {
      test = await db.collection('tests').findOne({ _id: new ObjectId(id) });
    }
    if (!test) {
      test = await db.collection('tests').findOne({ id: id });
    }

    if (!test) {
      return NextResponse.json({ error: 'Test not found.' }, { status: 404 });
    }

    if (userRole !== 'admin' && test.createdBy !== userId) {
      return NextResponse.json({ error: 'Forbidden. You can only add questions to your own tests.' }, { status: 403 });
    }

    const body = await req.json();
    const { 
      question_text, 
      category, 
      points, 
      explanation, 
      image_url, 
      required, 
      question_type,
      options,
      correct_answer,
      statements,
      zones
    } = body;

    if (!question_text || !question_text.trim()) {
      return NextResponse.json({ error: 'Question text is required.' }, { status: 400 });
    }

    const qType = question_type || 'single_choice';
    const newQuestionId = `Q_${Date.now()}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const newQuestion: any = {
      id: newQuestionId,
      levelId: test.id,
      question_text: question_text.trim(),
      text: question_text.trim(),
      category: category ? category.trim() : (test.category || 'General'),
      points: Number(points) || 1,
      explanation: explanation ? explanation.trim() : '',
      image_url: image_url ? image_url.trim() : '',
      required: !!required,
      question_type: qType,
      type: qType,
      options: [],
      correct_answer: [],
      createdBy: userId,
      createdAt: new Date()
    };

    if (['single_choice', 'multiple_choice'].includes(qType)) {
      const opts = Array.isArray(options) ? options.map((o: string) => String(o).trim()).filter(Boolean) : [];
      if (opts.length < 2) {
        return NextResponse.json({ error: 'Please provide at least 2 options.' }, { status: 400 });
      }
      const ans = Array.isArray(correct_answer) ? correct_answer : (correct_answer ? [correct_answer] : []);
      if (ans.length === 0) {
        return NextResponse.json({ error: 'Please select at least one correct answer.' }, { status: 400 });
      }
      newQuestion.options = opts;
      newQuestion.correct_answer = ans;
    } else if (['multiple_true_false', 'matrix_choice'].includes(qType)) {
      const stmts = Array.isArray(statements) ? statements.map((s: string) => String(s).trim()).filter(Boolean) : [];
      if (stmts.length === 0) {
        return NextResponse.json({ error: 'Please provide at least one statement.' }, { status: 400 });
      }
      let opt1 = 'True';
      let opt2 = 'False';
      if (Array.isArray(options) && options.length >= 2 && options[0] && options[1]) {
        opt1 = String(options[0]).trim();
        opt2 = String(options[1]).trim();
      } else if (qType === 'matrix_choice') {
        opt1 = 'Đúng';
        opt2 = 'Sai';
      }
      newQuestion.statements = stmts;
      newQuestion.options = [opt1, opt2];
      newQuestion.correct_answer = stmts.map((_: any, i: number) => {
        const val = Array.isArray(correct_answer) ? correct_answer[i] : opt1;
        if (!val) return opt1;
        const sVal = String(val).trim();
        if (sVal.toLowerCase() === opt1.toLowerCase() || (opt1.toLowerCase() === 'true' && sVal.toLowerCase() === 'true') || (opt1 === 'Đúng' && (sVal === 'Đúng' || sVal.toLowerCase() === 'true'))) {
          return opt1;
        }
        if (sVal.toLowerCase() === opt2.toLowerCase() || (opt2.toLowerCase() === 'false' && sVal.toLowerCase() === 'false') || (opt2 === 'Sai' && (sVal === 'Sai' || sVal.toLowerCase() === 'false'))) {
          return opt2;
        }
        return sVal;
      });
    } else if (qType === 'matching') {
      const ans = Array.isArray(correct_answer) ? correct_answer : [];
      if (ans.length < 2) {
        return NextResponse.json({ error: 'Matching questions require at least 2 pairs.' }, { status: 400 });
      }
      newQuestion.options = [];
      newQuestion.correct_answer = ans;
    } else if (qType === 'ordering') {
      const opts = Array.isArray(options) ? options.map((o: string) => String(o).trim()).filter(Boolean) : [];
      if (opts.length < 2) {
        return NextResponse.json({ error: 'Ordering questions require at least 2 items.' }, { status: 400 });
      }
      newQuestion.options = opts;
      newQuestion.correct_answer = opts;
    } else if (qType === 'hotspot') {
      if (!image_url || !image_url.trim()) {
        return NextResponse.json({ error: 'Hotspot questions require an Image URL.' }, { status: 400 });
      }
      const zoneList = Array.isArray(zones) ? zones : [];
      if (zoneList.length === 0) {
        return NextResponse.json({ error: 'Hotspot questions require at least one target zone.' }, { status: 400 });
      }
      const hasCorrect = zoneList.some((z: any) => !!z.isCorrect);
      if (!hasCorrect) {
        return NextResponse.json({ error: 'At least one zone must have isCorrect: true.' }, { status: 400 });
      }
      newQuestion.zones = zoneList.map((z: any) => ({
        id: z.id || `zone_${Date.now()}`,
        label: z.label ? String(z.label).trim() : 'Target Zone',
        x: Number(z.x) || 0,
        y: Number(z.y) || 0,
        width: Number(z.width) || 10,
        height: Number(z.height) || 10,
        isCorrect: !!z.isCorrect
      }));
      newQuestion.options = [];
      newQuestion.correct_answer = [];
    }

    const result = await db.collection('questions').insertOne(newQuestion);

    return NextResponse.json({
      success: true,
      question: {
        _id: result.insertedId.toString(),
        ...newQuestion
      }
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating question in educator test:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
