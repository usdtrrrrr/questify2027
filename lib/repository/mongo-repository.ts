import { MongoClient, Db, ObjectId } from 'mongodb';
import { Question } from '../types';
import {
  QuestionRepository,
  LevelSummary,
  UserSummary,
  UserListResult,
  TestSummary,
  AdminQuestionListResult,
  AdminStats
} from './index';

let cachedClient: MongoClient | null = null;
let cachedDb: Db | null = null;

async function connectToDatabase() {
  if (cachedClient && cachedDb) {
    return { client: cachedClient, db: cachedDb };
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('Please define the MONGODB_URI environment variable');
  }

  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db();

  cachedClient = client;
  cachedDb = db;
  return { client, db };
}

export class MongoQuestionRepository implements QuestionRepository {
  // Existing core methods
  async getQuestions(): Promise<Question[]> {
    return this.getQuestionsByLevel('level1_gm_1');
  }

  async getQuestionsByLevel(levelId: string): Promise<Question[]> {
    const { db } = await connectToDatabase();
    const questions = await db.collection('questions')
      .find({ levelId })
      .toArray();
      
    return questions.map(({ _id, levelId, ...q }) => q as unknown as Question);
  }

  async getQuestionsByCategory(category: string): Promise<Question[]> {
    const { db } = await connectToDatabase();
    const questions = await db.collection('questions')
      .find({ category })
      .toArray();
      
    return questions.map(({ _id, levelId, ...q }) => q as unknown as Question);
  }

  async listLevels(): Promise<LevelSummary[]> {
    const { db } = await connectToDatabase();
    
    const categories = [
      "Technology Basics",
      "Safety and Security",
      "Digital Citizenship",
      "Information Management",
      "Content Creation",
      "Communication",
      "Collaboration"
    ];

    const pipeline = [
      {
        $match: { levelId: { $ne: null, $exists: true } }
      },
      {
        $group: {
          _id: "$levelId",
          questionCount: { $sum: 1 },
          questions: { $push: "$$ROOT" }
        }
      },
      {
        $lookup: {
          from: "tests",
          localField: "_id",
          foreignField: "id",
          as: "testInfo"
        }
      }
    ];

    const results = await db.collection('questions').aggregate(pipeline).toArray();

    const summaries: LevelSummary[] = results.map(result => {
      const levelId = (result._id as string) || 'unknown';
      const testDoc = result.testInfo?.[0];
      
      const match = levelId.match(/level(\d+)_gm_(\d+)/);
      let name = testDoc?.title || levelId;
      if (!testDoc?.title && match) {
        name = `Level ${match[1]}: GM ${match[2]}`;
      }

      const stats = categories.map(cat => {
        const count = result.questions.filter((q: any) => q.category === cat).length;
        return { name: cat, count };
      }).filter(s => s.count > 0);

      const summary: LevelSummary = {
        id: levelId,
        name,
        questionCount: result.questionCount,
        stats,
        allowedModes: (testDoc && Array.isArray(testDoc.allowedModes) && testDoc.allowedModes.length > 0)
          ? testDoc.allowedModes
          : ['test']
      };

      if (testDoc) {
        if (testDoc.difficulty) summary.difficulty = testDoc.difficulty;
        if (testDoc.duration) summary.duration = testDoc.duration;
        if (testDoc.passing_threshold !== undefined) summary.passingThreshold = testDoc.passing_threshold;
      }

      return summary;
    });

    return summaries.sort((a, b) => a.name.localeCompare(b.name));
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

  // --- User management methods ---

  async getUserById(id: string): Promise<UserSummary | null> {
    const { db } = await connectToDatabase();
    let user: any = null;

    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      try {
        user = await db.collection('users').findOne(
          { _id: new ObjectId(id) },
          { projection: { passwordHash: 0, password: 0 } }
        );
      } catch (e) {}
    }
    if (!user) {
      user = await db.collection('users').findOne(
        { id },
        { projection: { passwordHash: 0, password: 0 } }
      );
    }
    if (!user) return null;

    return {
      _id: user._id.toString(),
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    };
  }

  async getUserByEmail(email: string): Promise<UserSummary | null> {
    const { db } = await connectToDatabase();
    const cleanEmail = email.trim().toLowerCase();
    const user = await db.collection('users').findOne(
      { email: { $regex: `^${cleanEmail}$`, $options: 'i' } },
      { projection: { passwordHash: 0, password: 0 } }
    );
    if (!user) return null;

    return {
      _id: user._id.toString(),
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    };
  }

  async getUsersByIds(ids: string[]): Promise<UserSummary[]> {
    const { db } = await connectToDatabase();
    if (!ids || ids.length === 0) return [];

    const objectIds: ObjectId[] = [];
    const stringIds: string[] = [];

    for (const id of ids) {
      if (/^[0-9a-fA-F]{24}$/.test(id)) {
        try {
          objectIds.push(new ObjectId(id));
        } catch (e) {
          stringIds.push(id);
        }
      } else {
        stringIds.push(id);
      }
    }

    const orClauses: any[] = [];
    if (objectIds.length > 0) orClauses.push({ _id: { $in: objectIds } });
    if (stringIds.length > 0) {
      orClauses.push({ id: { $in: stringIds } });
      orClauses.push({ email: { $in: stringIds } });
    }

    if (orClauses.length === 0) return [];

    const users = await db.collection('users')
      .find({ $or: orClauses }, { projection: { passwordHash: 0, password: 0 } })
      .toArray();

    return users.map(u => ({
      _id: u._id.toString(),
      email: u.email,
      role: u.role,
      createdAt: u.createdAt
    }));
  }

  async listUsers(filter?: { search?: string; role?: string }, page = 1, limit = 10): Promise<UserListResult> {
    const { db } = await connectToDatabase();
    const search = filter?.search || '';
    const roleFilter = filter?.role || '';
    const skip = (page - 1) * limit;

    const query: any = {};
    if (search) {
      query.email = { $regex: search, $options: 'i' };
    }
    if (roleFilter && ['user', 'educator', 'admin'].includes(roleFilter)) {
      query.role = roleFilter;
    }

    const [users, total] = await Promise.all([
      db.collection('users')
        .find(query, { projection: { passwordHash: 0, password: 0 } })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      db.collection('users').countDocuments(query)
    ]);

    const safeUsers: UserSummary[] = users.map(u => ({
      _id: u._id.toString(),
      email: u.email,
      role: u.role,
      createdAt: u.createdAt
    }));

    return {
      users: safeUsers,
      total,
      pages: Math.ceil(total / limit) || 1
    };
  }

  async updateUserRole(id: string, role: string): Promise<boolean> {
    const { db } = await connectToDatabase();
    let query: any;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: new ObjectId(id) };
    } else {
      query = { id };
    }

    const result = await db.collection('users').updateOne(
      query,
      { $set: { role } }
    );

    return result.matchedCount > 0 || result.modifiedCount > 0;
  }

  async deleteUser(id: string): Promise<boolean> {
    const { db } = await connectToDatabase();
    let query: any;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: new ObjectId(id) };
    } else {
      query = { id };
    }

    const result = await db.collection('users').deleteOne(query);
    return result.deletedCount > 0;
  }

  // --- Test management methods ---

  async listTests(filter?: { createdBy?: string }): Promise<TestSummary[]> {
    const { db } = await connectToDatabase();
    const query: any = {};
    if (filter?.createdBy) {
      query.createdBy = filter.createdBy;
    }

    const tests = await db.collection('tests').find(query).sort({ _id: -1 }).toArray();

    const [qCounts, sCounts] = await Promise.all([
      db.collection('questions').aggregate([
        { $group: { _id: "$levelId", count: { $sum: 1 } } }
      ]).toArray(),
      db.collection('results').aggregate([
        { $group: { _id: "$levelId", count: { $sum: 1 } } }
      ]).toArray()
    ]);
    const qCountMap = qCounts.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {} as Record<string, number>);
    const sCountMap = sCounts.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {} as Record<string, number>);

    const userIds = [...new Set(tests.map(t => t.createdBy).filter(Boolean))];
    const objectIds = userIds.map(id => {
      try { return new ObjectId(id); } catch(e) { return null; }
    }).filter(Boolean) as ObjectId[];
    
    let userMap: Record<string, string> = {};
    if (objectIds.length > 0) {
      const users = await db.collection('users').find({ _id: { $in: objectIds } }).toArray();
      userMap = users.reduce((acc, curr) => {
        acc[curr._id.toString()] = curr.email;
        return acc;
      }, {} as Record<string, string>);
    }

    return tests.map(t => ({
      _id: t._id.toString(),
      id: t.id,
      title: t.title,
      description: t.description || '',
      category: t.category || 'General',
      difficulty: t.difficulty || 'Medium',
      duration: t.duration || '40m',
      passing_threshold: t.passing_threshold ?? 75,
      is_published: !!t.is_published,
      allowedUsers: Array.isArray(t.allowedUsers) ? t.allowedUsers : [],
      allowedModes: (Array.isArray(t.allowedModes) && t.allowedModes.length > 0) ? t.allowedModes : ['test'],
      questionCount: qCountMap[t.id] || 0,
      submissionCount: sCountMap[t.id] || 0,
      createdBy: t.createdBy,
      creatorEmail: t.createdBy ? (userMap[t.createdBy] || 'Unknown User') : 'System',
      createdAt: t.createdAt
    }));
  }

  async getTestById(id: string): Promise<TestSummary | null> {
    const { db } = await connectToDatabase();
    let test: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      try {
        test = await db.collection('tests').findOne({ _id: new ObjectId(id) });
      } catch (e) {}
    }
    if (!test) {
      test = await db.collection('tests').findOne({ id });
    }

    if (!test) return null;

    return {
      _id: test._id.toString(),
      id: test.id,
      title: test.title,
      description: test.description || '',
      category: test.category || 'General',
      difficulty: test.difficulty || 'Medium',
      duration: test.duration || '40m',
      passing_threshold: test.passing_threshold ?? 75,
      is_published: !!test.is_published,
      allowedUsers: Array.isArray(test.allowedUsers) ? test.allowedUsers : [],
      allowedModes: (Array.isArray(test.allowedModes) && test.allowedModes.length > 0) ? test.allowedModes : ['test'],
      createdBy: test.createdBy,
      createdAt: test.createdAt
    };
  }

  async createTest(data: Partial<TestSummary> & Record<string, any>): Promise<TestSummary> {
    const { db } = await connectToDatabase();
    const { _id, ...rest } = data;

    let validModes: string[] = ['test'];
    if (Array.isArray(rest.allowedModes)) {
      const filtered = rest.allowedModes.filter((m: any) => m === 'train' || m === 'test');
      if (filtered.length > 0) {
        validModes = Array.from(new Set(filtered));
      }
    }

    const newTest: any = {
      ...rest,
      allowedUsers: Array.isArray(rest.allowedUsers) ? rest.allowedUsers : [],
      allowedModes: validModes,
      createdAt: rest.createdAt || new Date()
    };

    const result = await db.collection('tests').insertOne(newTest);
    return {
      _id: result.insertedId.toString(),
      ...newTest
    } as TestSummary;
  }

  async updateTest(id: string, data: Partial<TestSummary> & Record<string, any>): Promise<boolean> {
    const { db } = await connectToDatabase();
    let query: any;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: new ObjectId(id) };
    } else {
      query = { id };
    }

    const updateData: any = { ...data };
    if ('allowedUsers' in data && !Array.isArray(data.allowedUsers)) {
      updateData.allowedUsers = [];
    }

    if ('allowedModes' in data) {
      if (Array.isArray(data.allowedModes)) {
        const filtered = data.allowedModes.filter((m: any) => m === 'train' || m === 'test');
        updateData.allowedModes = filtered.length > 0 ? Array.from(new Set(filtered)) : ['test'];
      } else {
        updateData.allowedModes = ['test'];
      }
    }

    const result = await db.collection('tests').updateOne(query, { $set: updateData });
    return result.matchedCount > 0 || result.modifiedCount > 0;
  }

  async deleteTest(id: string): Promise<boolean> {
    const { db } = await connectToDatabase();
    let query: any;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      query = { _id: new ObjectId(id) };
    } else {
      query = { id };
    }

    const result = await db.collection('tests').deleteOne(query);
    return result.deletedCount > 0;
  }

  // --- Admin Question Bank methods ---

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
    const standardTypes = ['single_choice', 'multiple_choice', 'multiple_true_false', 'matching', 'matrix_choice', 'ordering', 'hotspot'];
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
      zones: Array.isArray(question.zones) ? question.zones : []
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

  // --- Admin Stats Overview ---

  async getStats(): Promise<AdminStats> {
    const { db } = await connectToDatabase();

    const [
      rolesAggregation,
      totalTests,
      totalQuestions,
      totalSubmissions
    ] = await Promise.all([
      db.collection('users').aggregate([
        { $group: { _id: "$role", count: { $sum: 1 } } }
      ]).toArray(),
      db.collection('tests').countDocuments(),
      db.collection('questions').countDocuments(),
      db.collection('results').countDocuments()
    ]);

    const roleCounts = rolesAggregation.reduce((acc, curr) => {
      const role = curr._id || 'user';
      acc[role] = curr.count;
      return acc;
    }, {} as Record<string, number>);

    const totalUsers = Object.values(roleCounts).reduce((a, b) => a + b, 0);

    return {
      totalUsers,
      totalTests,
      totalQuestions,
      totalSubmissions,
      roleCounts
    };
  }
}
