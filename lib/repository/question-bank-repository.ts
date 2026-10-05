// lib/repository/question-bank-repository.ts — Question bank queries and mutations
import { ObjectId } from 'mongodb';
import { connectToDatabase } from './db';
import { Question } from '../types';
import { AdminQuestionListResult } from './index';

export class MongoQuestionBankRepository {
  async getQuestions(): Promise<Question[]> {
    return this.getQuestionsForTest('level1_gm_1');
  }

  async getQuestionsByLevel(testId: string): Promise<Question[]> {
    return this.getQuestionsByTest(testId);
  }

  async getQuestionsByTest(testId: string): Promise<Question[]> {
    const { db } = await connectToDatabase();
    
    // 1. Look up test doc
    let testDoc: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(testId)) {
      try {
        testDoc = await db.collection('tests').findOne({ _id: new ObjectId(testId) });
      } catch (e) {}
    }
    if (!testDoc) {
      testDoc = await db.collection('tests').findOne({ id: testId });
    }
    if (!testDoc) {
      testDoc = await db.collection('tests').findOne({ _id: testId as any });
    }

    // Gather potential IDs
    const targetTestIds = [testId];
    if (testDoc?.id && !targetTestIds.includes(testDoc.id)) {
      targetTestIds.push(testDoc.id);
    }
    if (testDoc?._id && !targetTestIds.includes(testDoc._id.toString())) {
      targetTestIds.push(testDoc._id.toString());
    }

    // 2. Fetch direct questions
    let directQuestions = await db.collection('questions')
      .find({
        $or: [
          { testId: { $in: targetTestIds } },
          { levelId: { $in: targetTestIds } }
        ]
      })
      .toArray();

    // 3. Fetch referenced questions via questionIds
    let referencedQuestions: any[] = [];
    if (testDoc && Array.isArray(testDoc.questionIds) && testDoc.questionIds.length > 0) {
      const objectIds = testDoc.questionIds
        .filter((qid: string) => typeof qid === 'string' && /^[0-9a-fA-F]{24}$/.test(qid))
        .map((qid: string) => new ObjectId(qid));

      referencedQuestions = await db.collection('questions').find({
        $or: [
          { id: { $in: testDoc.questionIds } },
          { _id: { $in: objectIds } },
          { _id: { $in: testDoc.questionIds } }
        ]
      }).toArray();
    }

    // 4. Merge direct and referenced
    const questionMap = new Map();
    [...directQuestions, ...referencedQuestions].forEach(q => {
      const key = q.id || q._id.toString();
      if (!questionMap.has(key)) {
        questionMap.set(key, q);
      }
    });

    let finalQuestions = Array.from(questionMap.values());

    // 5. If 0 questions, check built-in level fallbacks (level1, level2, level3, gm, etc.)
    if (finalQuestions.length === 0) {
      if (testId === 'level1' || testId === 'level2') {
        const fallbackQs = await db.collection('questions')
          .find({
            $or: [
              { testId: `${testId}_gm_1` },
              { levelId: `${testId}_gm_1` }
            ]
          })
          .toArray();
        fallbackQs.forEach(q => {
          const key = q.id || q._id.toString();
          if (!questionMap.has(key)) questionMap.set(key, q);
        });
        finalQuestions = Array.from(questionMap.values());
      }
    }

    // 6. If still 0 questions and testDoc has tags/category, search by tag or category
    if (finalQuestions.length === 0 && testDoc) {
      const tags = Array.isArray(testDoc.tags) ? testDoc.tags : [];
      const category = testDoc.category;
      const tagQueries: any[] = [];
      if (category && category !== 'General') {
        tagQueries.push({ category: category });
      }
      tags.forEach((tag: string) => {
        tagQueries.push({ tags: tag });
        tagQueries.push({ category: tag });
        if (/^LV\d+/i.test(tag) || /^level\d+/i.test(tag)) {
          const numMatch = tag.match(/\d+/);
          if (numMatch) {
            tagQueries.push({ levelId: new RegExp(`level${numMatch[0]}`, 'i') });
            tagQueries.push({ testId: new RegExp(`level${numMatch[0]}`, 'i') });
          }
        }
      });

      if (tagQueries.length > 0) {
        const matchedByTag = await db.collection('questions')
          .find({ $or: tagQueries })
          .limit(30)
          .toArray();
        matchedByTag.forEach(q => {
          const key = q.id || q._id.toString();
          if (!questionMap.has(key)) questionMap.set(key, q);
        });
        finalQuestions = Array.from(questionMap.values());
      }
    }

    // 7. Ultimate fallback: If 0 questions in customized test, pull sample questions from active pool
    if (finalQuestions.length === 0) {
      const sampleQs = await db.collection('questions')
        .find({})
        .limit(20)
        .toArray();
      sampleQs.forEach(q => {
        const key = q.id || q._id.toString();
        if (!questionMap.has(key)) questionMap.set(key, q);
      });
      finalQuestions = Array.from(questionMap.values());
    }
      
    return finalQuestions.map(({ _id, levelId, testId: qTestId, ...q }) => {
      const resolvedTestId = qTestId || levelId || testId;
      return {
        _id: _id ? _id.toString() : q.id,
        id: q.id || (_id ? _id.toString() : `q_${Math.random().toString(36).slice(2, 8)}`),
        ...q,
        testId: resolvedTestId,
        levelId: resolvedTestId
      } as unknown as Question;
    });
  }

  async getQuestionsForTest(testId: string): Promise<any[]> {
    const { db } = await connectToDatabase();

    let testDoc: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(testId)) {
      try {
        testDoc = await db.collection('tests').findOne({ _id: new ObjectId(testId) });
      } catch (e) {}
    }
    if (!testDoc) {
      testDoc = await db.collection('tests').findOne({ id: testId });
    }

    // 1. Gather all potential test IDs for backward compatibility
    const targetTestIds = [testId];
    if (testDoc?.id && !targetTestIds.includes(testDoc.id)) {
      targetTestIds.push(testDoc.id);
    }
    if (testDoc?._id && !targetTestIds.includes(testDoc._id.toString())) {
      targetTestIds.push(testDoc._id.toString());
    }

    // 2. Fetch Questions (linked via testId or levelId)
    let directQuestions = await db.collection('questions')
      .find({
        $or: [
          { testId: { $in: targetTestIds } },
          { levelId: { $in: targetTestIds } }
        ]
      })
      .toArray();

    // 3. Fetch Referenced Questions (M-N pattern via questionIds array)
    let referencedQuestions: any[] = [];
    if (testDoc && Array.isArray(testDoc.questionIds) && testDoc.questionIds.length > 0) {
      const objectIds = testDoc.questionIds
        .filter((qid: string) => typeof qid === 'string' && /^[0-9a-fA-F]{24}$/.test(qid))
        .map((qid: string) => new ObjectId(qid));

      referencedQuestions = await db.collection('questions').find({
        $or: [
          { id: { $in: testDoc.questionIds } },
          { _id: { $in: objectIds } }
        ]
      }).toArray();
    }

    // 4. Merge and Deduplicate
    const questionMap = new Map();
    [...directQuestions, ...referencedQuestions].forEach(q => {
      const key = q.id || q._id.toString();
      if (!questionMap.has(key)) {
        questionMap.set(key, q);
      }
    });
    
    // Ensure stable sorting (fallback to object _id creation time)
    const finalQuestions = Array.from(questionMap.values()).sort((a, b) => {
      if (a._id && b._id) return a._id.toString().localeCompare(b._id.toString());
      return 0;
    });

    // 5. Safe format mapping for Client Components
    return finalQuestions.map(q => {
      const resolvedTestId = q.testId || q.levelId || testId;
      return {
        _id: q._id.toString(),
        id: q.id,
        question_text: q.question_text || q.text || 'Untitled Question',
        question_type: q.question_type || q.type || 'single_choice',
        category: q.category || 'General',
        points: q.points || 1,
        explanation: q.explanation || '',
        image_url: q.image_url || '',
        required: !!q.required,
        testId: resolvedTestId,
        levelId: resolvedTestId,
        options: Array.isArray(q.options) ? q.options : [],
        correct_answer: Array.isArray(q.correct_answer) ? q.correct_answer : (q.correct_answer ? [q.correct_answer] : []),
        statements: Array.isArray(q.statements) ? q.statements : [],
        zones: Array.isArray(q.zones) ? q.zones : [],
        classification_zones: Array.isArray(q.classification_zones) ? q.classification_zones : [],
        classification_items: Array.isArray(q.classification_items) ? q.classification_items : []
      };
    });
  }

  async getQuestionsByCategory(category: string): Promise<Question[]> {
    const { db } = await connectToDatabase();
    const questions = await db.collection('questions')
      .find({ category })
      .toArray();
      
    return questions.map(({ _id, levelId, testId, ...q }) => {
      const resolvedTestId = testId || levelId;
      return {
        ...q,
        testId: resolvedTestId,
        levelId: resolvedTestId
      } as unknown as Question;
    });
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
    return results.map(r => {
      const resolvedTestId = r.testId || r.levelId;
      return {
        ...r,
        testId: resolvedTestId,
        levelId: resolvedTestId
      };
    });
  }

  async getResultById(id: string): Promise<any | null> {
    if (!id || !id.trim()) return null;
    const cleanId = id.trim();
    const { db } = await connectToDatabase();
    let query: any = { _id: cleanId };
    if (ObjectId.isValid(cleanId) && cleanId.length === 24) {
      query = { $or: [{ _id: new ObjectId(cleanId) }, { _id: cleanId }] };
    }
    const result = await db.collection('results').findOne(query);
    if (!result) return null;
    const resolvedTestId = result.testId || result.levelId;
    return {
      ...result,
      testId: resolvedTestId,
      levelId: resolvedTestId
    };
  }

  async listQuestionsAdmin(
    filter?: { search?: string; testId?: string; levelId?: string; type?: string; explanationStatus?: string },
    page = 1,
    limit = 10
  ): Promise<AdminQuestionListResult> {
    const { db } = await connectToDatabase();
    const search = (filter?.search || '').trim();
    const filterTestId = (filter?.testId || filter?.levelId || '').trim();
    const type = (filter?.type || '').trim();
    const safeLimit = Math.max(1, Math.min(100, limit));
    const safePage = Math.max(1, page);
    const skip = (safePage - 1) * safeLimit;

    const query: any = {};
    const andConditions: any[] = [];

    const escapeRegex = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    if (search) {
      const escaped = escapeRegex(search);
      const searchOr: any[] = [
        { text: { $regex: escaped, $options: 'i' } },
        { question_text: { $regex: escaped, $options: 'i' } },
        { id: { $regex: escaped, $options: 'i' } },
        { prompt: { $regex: escaped, $options: 'i' } },
        { title: { $regex: escaped, $options: 'i' } },
        { category: { $regex: escaped, $options: 'i' } },
        { tags: { $in: [new RegExp(escaped, 'i')] } },
        { explanation: { $regex: escaped, $options: 'i' } },
        { levelId: { $regex: escaped, $options: 'i' } },
        { testId: { $regex: escaped, $options: 'i' } },
        { options: { $regex: escaped, $options: 'i' } },
        { 'options.text': { $regex: escaped, $options: 'i' } },
        { 'options.label': { $regex: escaped, $options: 'i' } }
      ];

      if (ObjectId.isValid(search) && search.length === 24) {
        try {
          searchOr.push({ _id: new ObjectId(search) });
        } catch (_) {}
      }

      andConditions.push({ $or: searchOr });
    }

    if (filterTestId) {
      let testIdVariants: string[] = [filterTestId];
      try {
        const testQuery: any[] = [{ id: filterTestId }, { levelId: filterTestId }];
        if (ObjectId.isValid(filterTestId) && filterTestId.length === 24) {
          testQuery.push({ _id: new ObjectId(filterTestId) });
        }
        const testDoc = await db.collection('tests').findOne({ $or: testQuery });
        if (testDoc) {
          if (testDoc.id) testIdVariants.push(testDoc.id);
          if (testDoc._id) testIdVariants.push(testDoc._id.toString());
          if (testDoc.levelId) testIdVariants.push(testDoc.levelId);
        }
      } catch (_) {}
      testIdVariants = [...new Set(testIdVariants)].filter(Boolean);

      andConditions.push({
        $or: [
          { testId: { $in: testIdVariants } },
          { levelId: { $in: testIdVariants } }
        ]
      });
    }

    if (type) {
      const typeVariants = [
        type,
        type.replace(/_/g, '-'),
        type.replace(/-/g, '_'),
        type.replace(/_/g, ' '),
        type.replace(/\s+/g, '_')
      ];
      const uniqueTypes = [...new Set(typeVariants)];
      const typeRegexes = uniqueTypes.map((t) => new RegExp(`^${escapeRegex(t)}$`, 'i'));
      andConditions.push({
        $or: [
          { type: { $in: typeRegexes } },
          { question_type: { $in: typeRegexes } }
        ]
      });
    }

    if (filter?.explanationStatus === 'has') {
      andConditions.push({
        explanation: { $exists: true, $type: 'string', $gt: '' }
      });
    } else if (filter?.explanationStatus === 'missing') {
      andConditions.push({
        $or: [
          { explanation: { $exists: false } },
          { explanation: null },
          { explanation: '' },
          { explanation: { $regex: /^\s*$/ } }
        ]
      });
    }

    if (andConditions.length > 0) {
      query.$and = andConditions;
    }

    const [questions, total, distinctTestIds, distinctLevelIds, rawTypes1, rawTypes2] = await Promise.all([
      db.collection('questions').find(query).sort({ _id: -1 }).skip(skip).limit(safeLimit).toArray(),
      db.collection('questions').countDocuments(query),
      db.collection('questions').distinct('testId'),
      db.collection('questions').distinct('levelId'),
      db.collection('questions').distinct('type'),
      db.collection('questions').distinct('question_type')
    ]);

    const safeQuestions = questions.map((q) => {
      const resolvedTestId = q.testId || q.levelId || 'None';
      const rawTestIds = Array.isArray(q.testIds)
        ? q.testIds
        : Array.isArray(q.levelIds)
        ? q.levelIds
        : [resolvedTestId];
      const safeTestIds = [...new Set(rawTestIds.map((t: any) => String(t || '').trim()).filter(Boolean))];

      return {
        _id: q._id.toString(),
        id: q.id || q._id.toString(),
        text: q.text || q.question_text || q.prompt || q.title || 'Untitled Question',
        question_text: q.question_text || q.text || q.prompt || q.title || 'Untitled Question',
        type: q.type || q.question_type || 'Unknown',
        question_type: q.question_type || q.type || 'Unknown',
        category: q.category || 'Uncategorized',
        tags: Array.isArray(q.tags) ? q.tags : [],
        testId: resolvedTestId,
        levelId: resolvedTestId,
        testIds: safeTestIds.length > 0 ? safeTestIds : [resolvedTestId],
        points: typeof q.points === 'number' ? q.points : 1,
        explanation: q.explanation || q.explaination || q.feedback || q.solution || '',
        isSharedToBank: !!q.isSharedToBank,
        createdBy: q.createdBy || ''
      };
    });

    const combinedTestIds = [...new Set([...distinctTestIds, ...distinctLevelIds])].filter(Boolean);
    const safeTypes = [...new Set([...rawTypes1, ...rawTypes2])].filter(Boolean);
    const standardTypes = [
      'single_choice',
      'multiple_choice',
      'multiple_true_false',
      'matching',
      'matrix_choice',
      'ordering',
      'hotspot',
      'svg_coloring'
    ];
    const allTypes = [...new Set([...safeTypes, ...standardTypes])];

    return {
      questions: safeQuestions,
      total,
      pages: Math.ceil(total / safeLimit) || 1,
      availableTests: combinedTestIds,
      availableLevels: combinedTestIds,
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

    const resolvedTestId = question.testId || question.levelId || 'None';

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
      isSharedToBank: !!question.isSharedToBank,
      createdBy: question.createdBy || '',
      tags: Array.isArray(question.tags) ? question.tags : [],
      question_type: question.question_type || question.type || 'single_choice',
      type: question.type || question.question_type || 'single_choice',
      testId: resolvedTestId,
      levelId: resolvedTestId,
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

    const updateData = { ...data };
    if (updateData.testId || updateData.levelId) {
      const resolved = updateData.testId || updateData.levelId;
      updateData.testId = resolved;
      updateData.levelId = resolved;
    }

    const result = await db.collection('questions').updateOne(query, { $set: updateData });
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

  async deleteQuestionsByTest(testId: string): Promise<number> {
    const { db } = await connectToDatabase();
    // SAFEGUARD: Never delete question documents from question bank when managing tests. Unlink only.
    const result = await db.collection('questions').updateMany({
      $or: [
        { testId },
        { levelId: testId }
      ]
    }, {
      $unset: { testId: "", levelId: "" }
    });
    return result.modifiedCount;
  }

  async deleteQuestionsByLevel(levelId: string): Promise<number> {
    return this.deleteQuestionsByTest(levelId);
  }

  async duplicateQuestions(sourceTestId: string, targetTestId: string): Promise<number> {
    const { db } = await connectToDatabase();
    const sourceQuestions = await db.collection('questions')
      .find({
        $or: [
          { testId: sourceTestId },
          { levelId: sourceTestId }
        ]
      })
      .toArray();

    if (sourceQuestions.length === 0) return 0;

    const clonedQuestions = sourceQuestions.map((q, idx) => {
      const { _id, ...rest } = q;
      return {
        ...rest,
        id: `${targetTestId}_q${idx + 1}_${Date.now()}`,
        testId: targetTestId,
        levelId: targetTestId,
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
    const testIdentifier = test.id || test._id.toString();

    const newQuestion: any = {
      ...data,
      id: newQuestionId,
      testId: testIdentifier,
      levelId: testIdentifier,
      category: data.category || test.category || 'General',
      isSharedToBank: !!data.isSharedToBank,
      tags: Array.isArray(data.tags) ? data.tags : [],
      createdBy: data.createdBy || '',
      createdAt: data.createdAt || new Date()
    };

    const result = await db.collection('questions').insertOne(newQuestion);

    return {
      _id: result.insertedId.toString(),
      ...newQuestion
    };
  }

  async bulkCreateQuestionsForTest(
    testId: string,
    questions: Record<string, any>[],
    userId?: string
  ): Promise<{ count: number; insertedIds: string[] }> {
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

    const testIdentifier = test ? (test.id || test._id.toString()) : testId;
    const defaultCategory = test?.category || 'General';

    if (!questions || questions.length === 0) {
      return { count: 0, insertedIds: [] };
    }

    const docs = questions.map((q, idx) => {
      const qId = q.id || `Q_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      return {
        ...q,
        id: qId,
        testId: testIdentifier,
        levelId: testIdentifier,
        category: q.category || defaultCategory,
        isSharedToBank: !!q.isSharedToBank,
        tags: Array.isArray(q.tags) ? q.tags : [],
        createdBy: q.createdBy || userId || '',
        createdAt: q.createdAt || new Date()
      };
    });

    const result = await db.collection('questions').insertMany(docs);
    const insertedIds = Object.values(result.insertedIds).map((id) => id.toString());
    return { count: result.insertedCount, insertedIds };
  }

  async listQuestionBankForImport(filter: { createdBy?: string; tags?: string[]; search?: string }): Promise<any[]> {
    const { db } = await connectToDatabase();
    const query: any = {};
    if (filter.createdBy) {
      query.$or = [
        { createdBy: filter.createdBy },
        { isSharedToBank: true },
        { createdBy: 'System' }
      ];
    }
    if (filter.tags && filter.tags.length > 0) {
      query.tags = { $all: filter.tags };
    }
    if (filter.search) {
      const searchRegex = { $regex: filter.search, $options: 'i' };
      const searchConditions = [
        { question_text: searchRegex },
        { text: searchRegex },
        { category: searchRegex },
        { tags: { $in: [new RegExp(filter.search, 'i')] } }
      ];
      if (query.$or) {
        query.$and = [
          { $or: query.$or },
          { $or: searchConditions }
        ];
        delete query.$or;
      } else {
        query.$or = searchConditions;
      }
    }
    const questions = await db.collection('questions').find(query).sort({ _id: -1 }).limit(300).toArray();
    return questions.map(q => {
      const resolvedTestId = q.testId || q.levelId;
      return {
        _id: q._id.toString(),
        id: q.id,
        question_text: q.question_text || q.text || 'Untitled Question',
        question_type: q.question_type || q.type || 'single_choice',
        category: q.category || 'General',
        tags: Array.isArray(q.tags) ? q.tags : [],
        points: typeof q.points === 'number' ? q.points : 1,
        options: Array.isArray(q.options) ? q.options : [],
        correct_answer: Array.isArray(q.correct_answer) ? q.correct_answer : (q.correct_answer ? [q.correct_answer] : []),
        explanation: q.explanation || '',
        testId: resolvedTestId,
        levelId: resolvedTestId,
        isSharedToBank: !!q.isSharedToBank,
        createdBy: q.createdBy || ''
      };
    });
  }
}

export const questionBankRepo = new MongoQuestionBankRepository();
