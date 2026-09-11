// lib/repository/question-bank-repository.ts — Question bank queries and mutations
import { ObjectId } from 'mongodb';
import { connectToDatabase } from './db';
import { Question } from '../types';
import { AdminQuestionListResult } from './index';

export class MongoQuestionBankRepository {
  async getQuestions(): Promise<Question[]> {
    return this.getQuestionsByLevel('level1_gm_1');
  }

  async getQuestionsByLevel(levelId: string): Promise<Question[]> {
    const { db } = await connectToDatabase();
    let questions = await db.collection('questions')
      .find({ levelId })
      .toArray();

    if (questions.length === 0 && (levelId === 'level1' || levelId === 'level2')) {
      questions = await db.collection('questions')
        .find({ levelId: `${levelId}_gm_1` })
        .toArray();
    }
      
    return questions.map(({ _id, levelId, ...q }) => q as unknown as Question);
  }

  async getQuestionsForTest(levelId: string): Promise<any[]> {
    const { db } = await connectToDatabase();
    const questions = await db.collection('questions')
      .find({ levelId })
      .sort({ _id: 1 })
      .toArray();

    return questions.map(q => ({
      _id: q._id.toString(),
      id: q.id,
      question_text: q.question_text || q.text || 'Untitled Question',
      question_type: q.question_type || q.type || 'single_choice',
      category: q.category || 'General',
      points: q.points || 1,
      explanation: q.explanation || '',
      image_url: q.image_url || '',
      required: !!q.required,
      levelId: q.levelId,
      options: Array.isArray(q.options) ? q.options : [],
      correct_answer: Array.isArray(q.correct_answer) ? q.correct_answer : (q.correct_answer ? [q.correct_answer] : []),
      statements: Array.isArray(q.statements) ? q.statements : [],
      zones: Array.isArray(q.zones) ? q.zones : []
    }));
  }

  async getQuestionsByCategory(category: string): Promise<Question[]> {
    const { db } = await connectToDatabase();
    const questions = await db.collection('questions')
      .find({ category })
      .toArray();
      
    return questions.map(({ _id, levelId, ...q }) => q as unknown as Question);
  }

  async getResultsByUser(userId: string, email?: string): Promise<any[]> {
    const { db } = await connectToDatabase();
    const orClauses: any[] = [{ userId }];
    if (email && email !== userId) {
      orClauses.push({ userId: email });
    }
    const results = await db.collection('results')
      .find(orClauses.length > 1 ? { $or: orClauses } : { userId })
      .sort({ submittedAt: -1 })
      .toArray();
    return results;
  }

  async getResultById(id: string): Promise<any | null> {
    if (!id || !id.trim()) return null;
    const cleanId = id.trim();
    const { db } = await connectToDatabase();
    let query: any = { _id: cleanId };
    if (ObjectId.isValid(cleanId) && cleanId.length === 24) {
      query = { $or: [{ _id: new ObjectId(cleanId) }, { _id: cleanId }] };
    }
    return await db.collection('results').findOne(query);
  }

  async listQuestionsAdmin(
    filter?: { search?: string; levelId?: string; type?: string },
    page = 1,
    limit = 10
  ): Promise<AdminQuestionListResult> {
    const { db } = await connectToDatabase();
    const search = filter?.search || '';
    const levelId = filter?.levelId || '';
    const type = filter?.type || '';
    const skip = (page - 1) * limit;

    const query: any = {};
    const andConditions: any[] = [];

    if (search) {
      andConditions.push({
        $or: [
          { text: { $regex: search, $options: 'i' } },
          { question_text: { $regex: search, $options: 'i' } }
        ]
      });
    }
    if (levelId) {
      andConditions.push({ levelId });
    }
    if (type) {
      andConditions.push({
        $or: [
          { type: type },
          { question_type: type }
        ]
      });
    }

    if (andConditions.length > 0) {
      query.$and = andConditions;
    }

    const [questions, total, availableLevels, rawTypes1, rawTypes2] = await Promise.all([
      db.collection('questions').find(query).sort({ _id: -1 }).skip(skip).limit(limit).toArray(),
      db.collection('questions').countDocuments(query),
      db.collection('questions').distinct('levelId'),
      db.collection('questions').distinct('type'),
      db.collection('questions').distinct('question_type')
    ]);

    const safeQuestions = questions.map(q => ({
      _id: q._id.toString(),
      id: q.id,
      text: q.text || q.question_text || 'Untitled Question',
      question_text: q.question_text || q.text || 'Untitled Question',
      type: q.type || q.question_type || 'Unknown',
      question_type: q.question_type || q.type || 'Unknown',
      category: q.category || 'Uncategorized',
      levelId: q.levelId || 'None',
      points: q.points || 1
    }));

    const safeLevels = availableLevels.filter(Boolean);
    const safeTypes = [...new Set([...rawTypes1, ...rawTypes2])].filter(Boolean);
    const standardTypes = ['single_choice', 'multiple_choice', 'multiple_true_false', 'matching', 'matrix_choice', 'ordering', 'hotspot', 'svg_coloring'];
    const allTypes = [...new Set([...safeTypes, ...standardTypes])];

    return {
      questions: safeQuestions,
      total,
      pages: Math.ceil(total / limit) || 1,
      availableLevels: safeLevels,
      availableTypes: allTypes
    };
  }

  async getQuestionById(id: string): Promise<any | null> {
    const { db } = await connectToDatabase();
    let question: any = null;

    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      try {
        question = await db.collection('questions').findOne({ _id: new ObjectId(id) });
      } catch (e) {}
    }
    if (!question) {
      question = await db.collection('questions').findOne({ id });
    }
    if (!question) return null;

    return {
      _id: question._id.toString(),
      id: question.id,
      question_text: question.question_text || question.text || '',
      text: question.text || question.question_text || '',
      category: question.category || '',
      points: question.points || 1,
      explanation: question.explanation || '',
      image_url: question.image_url || '',
      required: !!question.required,
      question_type: question.question_type || question.type || 'single_choice',
      type: question.type || question.question_type || 'single_choice',
      levelId: question.levelId || 'None',
      options: Array.isArray(question.options) ? question.options : [],
      correct_answer: Array.isArray(question.correct_answer)
        ? question.correct_answer
        : (question.correct_answer ? [question.correct_answer] : []),
      statements: Array.isArray(question.statements) ? question.statements : [],
      zones: Array.isArray(question.zones) ? question.zones : [],
      targets: Array.isArray(question.targets) ? question.targets : [],
      svg_asset_id: question.svg_asset_id,
      inline_svg: question.inline_svg,
      target_layer_ids: Array.isArray(question.target_layer_ids) ? question.target_layer_ids : []
    };
  }

  async updateQuestionById(id: string, data: Record<string, any>): Promise<boolean> {
    const { db } = await connectToDatabase();
    let query: any;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: new ObjectId(id) };
    } else {
      query = { id };
    }

    const result = await db.collection('questions').updateOne(query, { $set: data });
    return result.matchedCount > 0 || result.modifiedCount > 0;
  }

  async deleteQuestionById(id: string): Promise<boolean> {
    const { db } = await connectToDatabase();
    let query: any;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: new ObjectId(id) };
    } else {
      query = { id };
    }

    const result = await db.collection('questions').deleteOne(query);
    return result.deletedCount > 0;
  }

  async deleteQuestionsByLevel(levelId: string): Promise<number> {
    const { db } = await connectToDatabase();
    const result = await db.collection('questions').deleteMany({ levelId });
    return result.deletedCount;
  }

  async duplicateQuestions(sourceLevelId: string, targetLevelId: string): Promise<number> {
    const { db } = await connectToDatabase();
    const sourceQuestions = await db.collection('questions')
      .find({ levelId: sourceLevelId })
      .toArray();

    if (sourceQuestions.length === 0) return 0;

    const clonedQuestions = sourceQuestions.map((q, idx) => {
      const { _id, ...rest } = q;
      return {
        ...rest,
        id: `${targetLevelId}_q${idx + 1}_${Date.now()}`,
        levelId: targetLevelId,
        createdAt: new Date()
      };
    });

    const result = await db.collection('questions').insertMany(clonedQuestions);
    return result.insertedCount;
  }

  async createQuestionForTest(testId: string, data: Record<string, any>): Promise<any> {
    const { db } = await connectToDatabase();
    let test: any = null;

    if (/^[0-9a-fA-F]{24}$/.test(testId)) {
      try {
        test = await db.collection('tests').findOne({ _id: new ObjectId(testId) });
      } catch (e) {}
    }
    if (!test) {
      test = await db.collection('tests').findOne({ id: testId });
    }

    if (!test) {
      throw new Error('Test not found.');
    }

    const newQuestionId = data.id || `Q_${Date.now()}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const newQuestion: any = {
      ...data,
      id: newQuestionId,
      levelId: test.id,
      category: data.category || test.category || 'General',
      createdAt: data.createdAt || new Date()
    };

    const result = await db.collection('questions').insertOne(newQuestion);

    return {
      _id: result.insertedId.toString(),
      ...newQuestion
    };
  }

  async listQuestionBankForImport(filter: { createdBy?: string; tags?: string[]; search?: string }): Promise<any[]> {
    const { db } = await connectToDatabase();
    const query: any = {};
    if (filter.createdBy) {
      query.createdBy = filter.createdBy;
    }
    if (filter.tags && filter.tags.length > 0) {
      query.tags = { $all: filter.tags };
    }
    if (filter.search) {
      query.question_text = { $regex: filter.search, $options: 'i' };
    }
    const questions = await db.collection('questions').find(query).sort({ _id: -1 }).limit(200).toArray();
    return questions.map(q => ({
      _id: q._id.toString(),
      id: q.id,
      question_text: q.question_text || q.text || 'Untitled Question',
      question_type: q.question_type || q.type || 'single_choice',
      category: q.category || 'General',
      tags: Array.isArray(q.tags) ? q.tags : [],
      points: q.points || 1,
      levelId: q.levelId
    }));
  }
}

export const questionBankRepo = new MongoQuestionBankRepository();
