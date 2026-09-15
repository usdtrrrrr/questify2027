// lib/repository/results-repository.ts — Results & attempts repository for Quiz and Assessment data
import { ObjectId } from 'mongodb';
import { connectToDatabase } from './db';

export interface AttemptRecord {
  _id: string;
  userId: string;
  levelId: string;
  mode: 'train' | 'test';
  status?: 'in_progress' | 'completed' | 'abandoned';
  answers?: Record<string, any>;
  testTitle?: string;
  startedAt: Date | string;
  updatedAt?: Date | string;
  [key: string]: any;
}

export interface ResultRecord {
  attemptId?: string | null;
  mode?: 'train' | 'test' | string;
  userId: string;
  levelId: string;
  totalScore: number;
  maxPossibleScore: number;
  categoryScores?: any;
  questionResults?: any;
  submittedAt?: Date | string;
  notes?: string;
  isPassedOverride?: boolean;
  [key: string]: any;
}

export interface AdminResultSummary {
  _id: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  userRole?: string;
  levelId: string;
  testTitle?: string;
  mode: 'train' | 'test' | string;
  totalScore: number;
  maxPossibleScore: number;
  percentage: number;
  passingThreshold: number;
  isPassed: boolean;
  submittedAt: string | Date;
  categoryScores?: any[];
  questionResultsCount?: number;
  notes?: string;
  isPassedOverride?: boolean | null;
}

export interface AdminResultsFilter {
  search?: string;
  levelId?: string;
  mode?: string;
  status?: 'passed' | 'failed' | 'all';
  sort?: 'date-desc' | 'date-asc' | 'score-desc' | 'score-asc';
}

export interface AdminResultsStats {
  totalCount: number;
  passedCount: number;
  failedCount: number;
  passRate: number;
  avgScore: number;
  testModeCount: number;
  trainModeCount: number;
}

export interface AdminResultsListResponse {
  results: AdminResultSummary[];
  total: number;
  pages: number;
  page: number;
  limit: number;
  stats: AdminResultsStats;
  availableTests: { id: string; title: string }[];
}

function buildIdQuery(id: string): any {
  const cleanId = (id || '').trim();
  if (ObjectId.isValid(cleanId) && cleanId.length === 24) {
    return { $or: [{ _id: new ObjectId(cleanId) }, { _id: cleanId }] };
  }
  return { _id: cleanId };
}

export class MongoResultsRepository {
  /**
   * Create a new server-side quiz attempt record
   */
  async createAttempt(data: {
    userId?: string | null;
    levelId: string;
    mode: 'train' | 'test';
    startedAt?: Date;
  }): Promise<{ attemptId: string; levelId: string; mode: string }> {
    const { db } = await connectToDatabase();
    const attemptDoc = {
      userId: data.userId || 'anonymous',
      levelId: data.levelId,
      mode: data.mode,
      status: 'in_progress' as const,
      answers: {},
      startedAt: data.startedAt || new Date()
    };

    const insertResult = await db.collection('attempts').insertOne(attemptDoc);
    return {
      attemptId: insertResult.insertedId.toString(),
      levelId: data.levelId,
      mode: data.mode
    };
  }

  /**
   * Retrieve a quiz attempt by ID
   */
  async getAttemptById(attemptId: string | { attemptId?: string; id?: string; _id?: any }): Promise<AttemptRecord | null> {
    if (!attemptId) return null;
    let rawId: string;
    if (typeof attemptId === 'string') {
      rawId = attemptId;
    } else if (typeof attemptId === 'object') {
      rawId = attemptId.attemptId || attemptId.id || (attemptId._id ? attemptId._id.toString() : '');
    } else {
      rawId = String(attemptId);
    }
    const cleanId = rawId.trim();
    if (!cleanId) return null;

    const { db } = await connectToDatabase();

    let query: any;
    if (ObjectId.isValid(cleanId) && cleanId.length === 24) {
      query = { $or: [{ _id: new ObjectId(cleanId) }, { _id: cleanId }] };
    } else {
      query = { _id: cleanId };
    }

    const doc = await db.collection('attempts').findOne(query);
    if (!doc) return null;

    return {
      ...doc,
      _id: doc._id.toString()
    } as AttemptRecord;
  }

  /**
   * Update saved intermediate answers for an active attempt
   */
  async updateAttemptAnswers(attemptId: string, answers: Record<string, any>): Promise<boolean> {
    if (!attemptId || !attemptId.trim()) return false;
    const { db } = await connectToDatabase();
    const query = buildIdQuery(attemptId);
    const res = await db.collection('attempts').updateOne(query, {
      $set: {
        answers: answers || {},
        updatedAt: new Date()
      }
    });
    return res.matchedCount > 0;
  }

  /**
   * Mark an attempt as completed once final assessment is submitted
   */
  async markAttemptCompleted(attemptId: string): Promise<boolean> {
    if (!attemptId || !attemptId.trim()) return false;
    const { db } = await connectToDatabase();
    const query = buildIdQuery(attemptId);
    const now = new Date();
    const res = await db.collection('attempts').updateOne(query, {
      $set: {
        status: 'completed',
        completedAt: now,
        updatedAt: now
      }
    });
    return res.matchedCount > 0;
  }

  /**
   * Retrieve in-progress attempts for a user with resolved test title
   */
  async getActiveAttemptsByUser(userId: string, email?: string): Promise<AttemptRecord[]> {
    if (!userId && !email) return [];
    const { db } = await connectToDatabase();

    const userClauses: any[] = [];
    if (userId) userClauses.push({ userId });
    if (email && email !== userId) userClauses.push({ userId: email });

    const userQuery = userClauses.length > 1 ? { $or: userClauses } : userClauses[0];

    // Fetch attempts that are in progress (or legacy documents without status that haven't been completed)
    const [rawAttempts, completedResults] = await Promise.all([
      db.collection('attempts')
        .find({
          ...userQuery,
          status: { $in: ['in_progress', null] }
        })
        .sort({ startedAt: -1 })
        .toArray(),
      db.collection('results')
        .find(
          { ...userQuery, attemptId: { $exists: true, $ne: null } },
          { projection: { attemptId: 1 } }
        )
        .toArray()
    ]);

    const completedAttemptIds = new Set(
      completedResults.map(r => String(r.attemptId)).filter(Boolean)
    );

    // Filter out attempts that already have a finished result in results collection
    const activeDocs = rawAttempts.filter(doc => {
      const idStr = doc._id.toString();
      return !completedAttemptIds.has(idStr);
    });

    if (activeDocs.length === 0) return [];

    // Lookup test titles from tests collection matching id or _id
    const levelIds = [...new Set(activeDocs.map(a => a.levelId).filter(Boolean))];
    const objectIds = levelIds
      .filter(id => /^[0-9a-fA-F]{24}$/.test(id))
      .map(id => new ObjectId(id));

    const tests = await db.collection('tests').find({
      $or: [
        { id: { $in: levelIds } },
        { _id: { $in: objectIds } }
      ]
    }, { projection: { id: 1, _id: 1, title: 1, name: 1 } }).toArray();

    const titleMap = new Map<string, string>();
    for (const t of tests) {
      const title = t.title || t.name || '';
      if (t.id) titleMap.set(String(t.id), title);
      if (t._id) titleMap.set(t._id.toString(), title);
    }

    return activeDocs.map(doc => ({
      ...doc,
      _id: doc._id.toString(),
      status: doc.status || 'in_progress',
      testTitle: titleMap.get(doc.levelId) || doc.levelId
    })) as AttemptRecord[];
  }

  /**
   * Create and persist a graded quiz result
   */
  async createResult(data: ResultRecord): Promise<string | null> {
    const { db } = await connectToDatabase();
    const { _id, ...rest } = data;
    const resultDoc: any = {
      ...rest,
      submittedAt: rest.submittedAt || new Date()
    };

    const insertRes = await db.collection('results').insertOne(resultDoc);
    return insertRes.insertedId.toString();
  }

  /**
   * Fetch result document by ID
   */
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

  /**
   * Retrieve submission results by user
   */
  async getResultsByUser(userId: string, email?: string): Promise<any[]> {
    const { db } = await connectToDatabase();
    const orClauses: any[] = [{ userId }];
    if (email && email !== userId) {
      orClauses.push({ userId: email });
    }

    return await db.collection('results')
      .find(orClauses.length > 1 ? { $or: orClauses } : { userId })
      .sort({ submittedAt: -1 })
      .toArray();
  }

  /**
   * List results for Admin with search, filters, metrics and pagination
   */
  async listResultsAdmin(
    filter?: AdminResultsFilter,
    page: number = 1,
    limit: number = 10
  ): Promise<AdminResultsListResponse> {
    const { db } = await connectToDatabase();

    // 1. Fetch tests for mapping
    const testDocs = await db.collection('tests').find({}, { projection: { id: 1, _id: 1, title: 1, passing_threshold: 1 } }).toArray();
    const testMap: Record<string, { title: string; passingThreshold: number }> = {};
    const availableTestsList: { id: string; title: string }[] = [];
    const seenTestIds = new Set<string>();

    for (const t of testDocs) {
      const key = t.id || t._id.toString();
      const title = t.title || key;
      const passingThreshold = Number(t.passing_threshold) || 70;
      testMap[key] = { title, passingThreshold };
      if (t._id) {
        testMap[t._id.toString()] = { title, passingThreshold };
      }
      if (!seenTestIds.has(key)) {
        seenTestIds.add(key);
        availableTestsList.push({ id: key, title });
      }
    }

    // 2. Fetch users for mapping
    const userDocs = await db.collection('users').find({}, { projection: { id: 1, _id: 1, email: 1, username: 1, displayName: 1, role: 1 } }).toArray();
    const userMap: Record<string, { email?: string; name?: string; role?: string }> = {};

    for (const u of userDocs) {
      const email = u.email || '';
      const name = u.displayName || u.username || (email ? email.split('@')[0] : 'User');
      const role = u.role || 'user';
      const info = { email, name, role };
      if (u._id) userMap[u._id.toString()] = info;
      if (u.id) userMap[u.id] = info;
      if (email) userMap[email] = info;
      if (u.username) userMap[u.username] = info;
    }

    // 3. Query all results with base filters
    const resultsQuery: any = {};

    if (filter?.levelId && filter.levelId !== 'all') {
      resultsQuery.levelId = filter.levelId;
    }

    if (filter?.mode && filter.mode !== 'all') {
      if (filter.mode === 'test') {
        resultsQuery.mode = { $in: ['test', null, undefined] };
      } else {
        resultsQuery.mode = filter.mode;
      }
    }

    const allDocs = await db.collection('results').find(resultsQuery).sort({ submittedAt: -1, _id: -1 }).toArray();

    // 4. Enrich and compute fields
    const searchLower = (filter?.search || '').trim().toLowerCase();

    let mapped: AdminResultSummary[] = allDocs.map((doc: any) => {
      const id = doc._id.toString();
      const userId = doc.userId || 'anonymous';
      const userInfo = userMap[userId] || {};
      const userEmail = userInfo.email || (userId.includes('@') ? userId : '');
      const userName = userInfo.name || (userId.includes('@') ? userId.split('@')[0] : userId);
      const userRole = userInfo.role || 'user';

      const levelId = doc.levelId || 'unknown';
      const testInfo = testMap[levelId] || { title: levelId, passingThreshold: 70 };
      const testTitle = testInfo.title;
      const passingThreshold = testInfo.passingThreshold;

      const totalScore = Number(doc.totalScore) || 0;
      const maxPossibleScore = Number(doc.maxPossibleScore) || 0;
      const percentage = maxPossibleScore > 0 ? Math.round((totalScore / maxPossibleScore) * 100) : 0;

      const isPassed = typeof doc.isPassedOverride === 'boolean'
        ? doc.isPassedOverride
        : percentage >= passingThreshold;

      return {
        _id: id,
        userId,
        userEmail,
        userName,
        userRole,
        levelId,
        testTitle,
        mode: doc.mode || 'test',
        totalScore,
        maxPossibleScore,
        percentage,
        passingThreshold,
        isPassed,
        submittedAt: doc.submittedAt || new Date(),
        categoryScores: doc.categoryScores || [],
        questionResultsCount: Array.isArray(doc.questionResults) ? doc.questionResults.length : 0,
        notes: doc.notes || '',
        isPassedOverride: typeof doc.isPassedOverride === 'boolean' ? doc.isPassedOverride : null
      };
    });

    // 5. Calculate platform stats on this collection
    const totalCount = mapped.length;
    const passedCount = mapped.filter(r => r.isPassed).length;
    const failedCount = totalCount - passedCount;
    const passRate = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;
    const avgScore = totalCount > 0
      ? Math.round(mapped.reduce((acc, r) => acc + r.percentage, 0) / totalCount)
      : 0;
    const testModeCount = mapped.filter(r => r.mode === 'test' || !r.mode).length;
    const trainModeCount = mapped.filter(r => r.mode === 'train').length;

    const stats: AdminResultsStats = {
      totalCount,
      passedCount,
      failedCount,
      passRate,
      avgScore,
      testModeCount,
      trainModeCount
    };

    // 6. Filter by search query
    if (searchLower) {
      mapped = mapped.filter(r => {
        return (
          r._id.toLowerCase().includes(searchLower) ||
          r.userId.toLowerCase().includes(searchLower) ||
          (r.userEmail && r.userEmail.toLowerCase().includes(searchLower)) ||
          (r.userName && r.userName.toLowerCase().includes(searchLower)) ||
          r.levelId.toLowerCase().includes(searchLower) ||
          (r.testTitle && r.testTitle.toLowerCase().includes(searchLower)) ||
          (r.notes && r.notes.toLowerCase().includes(searchLower))
        );
      });
    }

    // 7. Filter by passed/failed status
    if (filter?.status && filter.status !== 'all') {
      if (filter.status === 'passed') {
        mapped = mapped.filter(r => r.isPassed);
      } else if (filter.status === 'failed') {
        mapped = mapped.filter(r => !r.isPassed);
      }
    }

    // 8. Sort
    const sort = filter?.sort || 'date-desc';
    mapped.sort((a, b) => {
      if (sort === 'date-asc') {
        return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
      }
      if (sort === 'score-desc') {
        return b.percentage - a.percentage;
      }
      if (sort === 'score-asc') {
        return a.percentage - b.percentage;
      }
      // default: date-desc
      return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    });

    // 9. Paginate
    const total = mapped.length;
    const safePage = Math.max(1, page);
    const safeLimit = Math.max(1, Math.min(100, limit));
    const pages = Math.ceil(total / safeLimit) || 1;
    const offset = (safePage - 1) * safeLimit;
    const pagedResults = mapped.slice(offset, offset + safeLimit);

    return {
      results: pagedResults,
      total,
      pages,
      page: safePage,
      limit: safeLimit,
      stats,
      availableTests: availableTestsList
    };
  }

  /**
   * Fetch detailed result for Admin with resolved user, test and questions
   */
  async getResultByIdAdmin(id: string): Promise<any | null> {
    if (!id || !id.trim()) return null;
    const { db } = await connectToDatabase();
    const query = buildIdQuery(id);
    const doc = await db.collection('results').findOne(query);
    if (!doc) return null;

    const [testDoc, userDoc] = await Promise.all([
      db.collection('tests').findOne({
        $or: [
          { id: doc.levelId },
          ...(ObjectId.isValid(doc.levelId) ? [{ _id: new ObjectId(doc.levelId) }] : [{ _id: doc.levelId }])
        ]
      }),
      db.collection('users').findOne({
        $or: [
          { email: doc.userId },
          { id: doc.userId },
          { username: doc.userId },
          ...(ObjectId.isValid(doc.userId) ? [{ _id: new ObjectId(doc.userId) }] : [])
        ]
      })
    ]);

    const passingThreshold = Number(testDoc?.passing_threshold) || 70;
    const totalScore = Number(doc.totalScore) || 0;
    const maxPossibleScore = Number(doc.maxPossibleScore) || 0;
    const percentage = maxPossibleScore > 0 ? Math.round((totalScore / maxPossibleScore) * 100) : 0;
    const isPassed = typeof doc.isPassedOverride === 'boolean'
      ? doc.isPassedOverride
      : percentage >= passingThreshold;

    return {
      ...doc,
      _id: doc._id.toString(),
      testTitle: testDoc?.title || doc.levelId,
      passingThreshold,
      percentage,
      isPassed,
      userDisplayName: userDoc?.displayName || userDoc?.username || doc.userId,
      userEmail: userDoc?.email || (doc.userId.includes('@') ? doc.userId : ''),
      userRole: userDoc?.role || 'user'
    };
  }

  /**
   * Manually create a result record (Admin)
   */
  async createResultAdmin(data: {
    userId: string;
    levelId: string;
    mode?: string;
    totalScore: number;
    maxPossibleScore: number;
    submittedAt?: Date | string;
    notes?: string;
    isPassedOverride?: boolean;
    categoryScores?: any[];
    questionResults?: any[];
  }): Promise<string> {
    const { db } = await connectToDatabase();
    const resultDoc = {
      userId: data.userId.trim(),
      levelId: data.levelId.trim(),
      mode: data.mode || 'test',
      totalScore: Number(data.totalScore) || 0,
      maxPossibleScore: Number(data.maxPossibleScore) || 100,
      submittedAt: data.submittedAt ? new Date(data.submittedAt) : new Date(),
      notes: data.notes || '',
      categoryScores: data.categoryScores || [],
      questionResults: data.questionResults || [],
      ...(typeof data.isPassedOverride === 'boolean' ? { isPassedOverride: data.isPassedOverride } : {})
    };

    const res = await db.collection('results').insertOne(resultDoc);
    return res.insertedId.toString();
  }

  /**
   * Update a result record (Admin)
   */
  async updateResultAdmin(
    id: string,
    data: {
      totalScore?: number;
      maxPossibleScore?: number;
      mode?: string;
      userId?: string;
      levelId?: string;
      notes?: string;
      isPassedOverride?: boolean;
      submittedAt?: Date | string;
      categoryScores?: any[];
      questionResults?: any[];
    }
  ): Promise<boolean> {
    if (!id || !id.trim()) return false;
    const { db } = await connectToDatabase();
    const query = buildIdQuery(id);

    const updateDoc: any = {};
    if (data.totalScore !== undefined) updateDoc.totalScore = Number(data.totalScore);
    if (data.maxPossibleScore !== undefined) updateDoc.maxPossibleScore = Number(data.maxPossibleScore);
    if (data.mode !== undefined) updateDoc.mode = data.mode;
    if (data.userId !== undefined) updateDoc.userId = data.userId.trim();
    if (data.levelId !== undefined) updateDoc.levelId = data.levelId.trim();
    if (data.notes !== undefined) updateDoc.notes = data.notes;
    if (data.isPassedOverride !== undefined) updateDoc.isPassedOverride = data.isPassedOverride;
    if (data.submittedAt !== undefined) updateDoc.submittedAt = new Date(data.submittedAt);
    if (Array.isArray(data.categoryScores)) updateDoc.categoryScores = data.categoryScores;
    if (Array.isArray(data.questionResults)) updateDoc.questionResults = data.questionResults;
    updateDoc.updatedAt = new Date();

    const res = await db.collection('results').updateOne(query, { $set: updateDoc });
    return res.matchedCount > 0;
  }

  /**
   * Delete a single result (Admin)
   */
  async deleteResultAdmin(id: string): Promise<boolean> {
    if (!id || !id.trim()) return false;
    const { db } = await connectToDatabase();
    const query = buildIdQuery(id);
    const res = await db.collection('results').deleteOne(query);
    return res.deletedCount > 0;
  }

  /**
   * Bulk delete results (Admin)
   */
  async deleteResultsBulkAdmin(ids: string[]): Promise<number> {
    if (!Array.isArray(ids) || ids.length === 0) return 0;
    const { db } = await connectToDatabase();
    const objectIds: ObjectId[] = [];
    const stringIds: string[] = [];

    for (const id of ids) {
      if (!id || typeof id !== 'string') continue;
      const clean = id.trim();
      stringIds.push(clean);
      if (ObjectId.isValid(clean) && clean.length === 24) {
        objectIds.push(new ObjectId(clean));
      }
    }

    const deleteQuery: any = {
      $or: [
        { _id: { $in: stringIds } },
        ...(objectIds.length > 0 ? [{ _id: { $in: objectIds } }] : [])
      ]
    };

    const res = await db.collection('results').deleteMany(deleteQuery);

    return res.deletedCount || 0;
  }
}

export const resultsRepo = new MongoResultsRepository();
