// lib/repository/results-repository.ts — Results & attempts repository for Quiz and Assessment data
import { ObjectId } from 'mongodb';
import { connectToDatabase } from './db';

export interface AttemptRecord {
  _id: string;
  userId: string;
  testId: string;
  levelId: string;
  mode: 'train' | 'test' | 'perfect';
  status?: 'in_progress' | 'completed' | 'abandoned';
  answers?: Record<string, any>;
  testTitle?: string;
  flagged?: boolean;
  flaggedAt?: Date | string;
  flaggedQuestionId?: string;
  flagReason?: string;
  clientClaimedCorrect?: boolean;
  clientResult?: boolean;
  serverEvaluatedCorrect?: boolean;
  isOfficial?: boolean;
  startedAt: Date | string;
  updatedAt?: Date | string;
  [key: string]: any;
}

export interface ResultRecord {
  attemptId?: string | null;
  mode?: 'train' | 'test' | string;
  userId: string;
  testId?: string;
  levelId?: string;
  totalScore: number;
  maxPossibleScore: number;
  categoryScores?: any;
  questionResults?: any;
  submittedAt?: Date | string;
  flagged?: boolean;
  flaggedAt?: Date | string;
  flaggedQuestionId?: string;
  flagReason?: string;
  isOfficial?: boolean;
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
  testId: string;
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
  testId?: string;
  levelId?: string;
  mode?: string;
  status?: 'passed' | 'failed' | 'all';
  sort?: 'date-desc' | 'date-asc' | 'score-desc' | 'score-asc';
  excludeFlagged?: boolean;
}

export interface AdminResultsStats {
  totalCount: number;
  passedCount: number;
  failedCount: number;
  passRate: number;
  avgScore: number;
  testModeCount: number;
  trainModeCount: number;
  trendData?: any[];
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
    testId?: string;
    levelId?: string;
    mode: 'train' | 'test' | 'perfect';
    isGuest?: boolean;
    guestName?: string | null;
    guestSessionId?: string | null;
    isPreview?: boolean;
    startedAt?: Date;
  }): Promise<{ attemptId: string; testId: string; levelId: string; mode: string; id?: string; _id?: string; isGuest?: boolean; guestName?: string | null; isPreview?: boolean; startedAt: Date }> {
    const { db } = await connectToDatabase();
    const effectiveTestId = (data.testId || data.levelId || '').trim();
    const now = data.startedAt || new Date();
    const attemptDoc = {
      userId: data.userId || (data.guestSessionId ? `guest_${data.guestSessionId}` : 'anonymous'),
      testId: effectiveTestId,
      levelId: effectiveTestId,
      mode: data.mode,
      isGuest: Boolean(data.isGuest),
      guestName: data.guestName || null,
      guestSessionId: data.guestSessionId || null,
      isPreview: Boolean(data.isPreview),
      status: 'in-progress' as const,
      answers: {},
      startedAt: now,
      updatedAt: now
    };

    const insertResult = await db.collection('attempts').insertOne(attemptDoc);
    const idStr = insertResult.insertedId.toString();
    return {
      _id: idStr,
      id: idStr,
      attemptId: idStr,
      testId: effectiveTestId,
      levelId: effectiveTestId,
      mode: data.mode,
      isGuest: Boolean(data.isGuest),
      guestName: data.guestName || null,
      isPreview: Boolean(data.isPreview),
      startedAt: now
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

    const resolvedTestId = doc.testId || doc.levelId || '';

    return {
      ...doc,
      _id: doc._id.toString(),
      testId: resolvedTestId,
      levelId: resolvedTestId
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
   * Mark an attempt as completed once final assessment or practice is finished
   */
  async markAttemptCompleted(attemptId: string, metadata?: { 
    totalTimeSeconds?: number; 
    resetCount?: number; 
    bestStreak?: number; 
    finalScore?: number; 
    firstTryCorrect?: number; 
    firstTryIncorrect?: number; 
    wrongByQuestion?: Record<string, number>;
    [key: string]: any 
  }): Promise<boolean> {
    if (!attemptId || !attemptId.trim()) return false;
    const { db } = await connectToDatabase();
    const query = buildIdQuery(attemptId);
    const now = new Date();
    const updateDoc: any = {
      status: 'completed',
      completedAt: now,
      updatedAt: now
    };
    if (metadata && typeof metadata === 'object') {
      for (const [key, value] of Object.entries(metadata)) {
        if (key !== 'status' && key !== '_id' && key !== 'id' && value !== undefined) {
          updateDoc[key] = value;
        }
      }
    }
    const res = await db.collection('attempts').updateOne(query, {
      $set: updateDoc
    });
    return res.matchedCount > 0;
  }

  /**
   * Flag an attempt due to client-server evaluation mismatch or suspicious activity
   */
  async flagAttempt(
    attemptId: string,
    details: {
      flaggedQuestionId: string;
      clientClaimedCorrect?: boolean;
      clientResult?: boolean;
      serverEvaluatedCorrect?: boolean;
      reason?: string;
    }
  ): Promise<boolean> {
    if (!attemptId || !attemptId.trim()) return false;
    const { db } = await connectToDatabase();
    const query = buildIdQuery(attemptId);
    const now = new Date();
    const clientOutcome = details.clientResult !== undefined ? details.clientResult : details.clientClaimedCorrect;
    const res = await db.collection('attempts').updateOne(query, {
      $set: {
        flagged: true,
        flaggedAt: now,
        flaggedQuestionId: details.flaggedQuestionId,
        flagReason: details.reason || 'CLIENT_SERVER_MISMATCH',
        clientClaimedCorrect: clientOutcome,
        clientResult: clientOutcome,
        serverEvaluatedCorrect: details.serverEvaluatedCorrect,
        isOfficial: false,
        updatedAt: now
      }
    });
    return res.matchedCount > 0;
  }

  /**
   * Delete / discard an attempt by ID
   */
  async deleteAttempt(attemptId: string): Promise<boolean> {
    if (!attemptId || !attemptId.trim()) return false;
    const { db } = await connectToDatabase();
    const query = buildIdQuery(attemptId);
    const res = await db.collection('attempts').deleteOne(query);
    return res.deletedCount > 0;
  }

  /**
   * Retrieve in-progress attempts for the currently authenticated user
   * CORE SECURITY REQUIREMENT:
   * Must strictly filter by current user's ID/email. If currentUserId is missing or unauthenticated,
   * MUST return an empty array [] immediately so other users' data is never exposed.
   * Query format: db.attempts.find({ userId: currentUserId, status: { $in: ['in-progress', 'in_progress', null] }, updatedAt: { $gte: sevenDaysAgo } })
   */
  async getActiveAttemptsByUser(userId: string, email?: string): Promise<AttemptRecord[]> {
    const currentUserId = (userId || '').trim();
    const currentUserEmail = (email || '').trim();

    // Strict security check: unauthenticated/anonymous users must never get in-progress attempts
    if ((!currentUserId || currentUserId === 'anonymous') && !currentUserEmail) {
      return [];
    }

    const { db } = await connectToDatabase();

    const userClauses: any[] = [];
    if (currentUserId && currentUserId !== 'anonymous') userClauses.push({ userId: currentUserId });
    if (currentUserEmail && currentUserEmail !== currentUserId) userClauses.push({ userId: currentUserEmail });

    if (userClauses.length === 0) {
      return [];
    }

    const userQuery = userClauses.length > 1 ? { $or: userClauses } : userClauses[0];

    // Determine cutoff threshold: strictly 7 days ago
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const sevenDaysAgoIso = sevenDaysAgo.toISOString();

    // Non-blocking asynchronous cleanup of expired in-progress attempts (> 7 days)
    db.collection('attempts')
      .deleteMany({
        status: { $in: ['in-progress', 'in_progress', null] },
        $and: [
          {
            $or: [
              { updatedAt: { $lt: sevenDaysAgo } },
              { updatedAt: { $lt: sevenDaysAgoIso } },
              { updatedAt: { $exists: false } },
              { updatedAt: null }
            ]
          },
          {
            $or: [
              { startedAt: { $lt: sevenDaysAgo } },
              { startedAt: { $lt: sevenDaysAgoIso } },
              { createdAt: { $lt: sevenDaysAgo } },
              { createdAt: { $lt: sevenDaysAgoIso } },
              { startedAt: { $exists: false } },
              { startedAt: null }
            ]
          }
        ]
      })
      .catch((err) => {
        console.error('Failed to cleanup expired in-progress attempts:', err);
      });

    // Query filter ensuring only in-progress attempts updated or started within the last 7 days are retrieved
    const recentDateFilter = {
      $or: [
        { updatedAt: { $gte: sevenDaysAgo } },
        { updatedAt: { $gte: sevenDaysAgoIso } },
        {
          $and: [
            { $or: [{ updatedAt: { $exists: false } }, { updatedAt: null }] },
            {
              $or: [
                { startedAt: { $gte: sevenDaysAgo } },
                { startedAt: { $gte: sevenDaysAgoIso } },
                { createdAt: { $gte: sevenDaysAgo } },
                { createdAt: { $gte: sevenDaysAgoIso } }
              ]
            }
          ]
        }
      ]
    };

    // Construct robust $and query so userQuery's $or is never overwritten by recentDateFilter's $or
    const attemptsQuery = {
      $and: [
        userQuery,
        { status: { $in: ['in-progress', 'in_progress', null] } },
        recentDateFilter
      ]
    };

    const completedResultsQuery = {
      $and: [
        userQuery,
        { attemptId: { $exists: true, $ne: null } }
      ]
    };

    // Fetch attempts that are strictly in progress for this specific user
    const [rawAttempts, completedResults] = await Promise.all([
      db.collection('attempts')
        .find(attemptsQuery)
        .sort({ updatedAt: -1, startedAt: -1 })
        .toArray(),
      db.collection('results')
        .find(
          completedResultsQuery,
          { projection: { attemptId: 1 } }
        )
        .toArray()
    ]);

    const completedAttemptIds = new Set(
      completedResults.map(r => String(r.attemptId)).filter(Boolean)
    );

    const validUserIds = new Set(
      [currentUserId, currentUserEmail].filter((u): u is string => !!u && u !== 'anonymous')
    );

    // Filter out attempts that already have a finished result in results collection,
    // verify 7-day freshness, ensure strict ownership by the current user,
    // and ensure only genuine in-progress work (at least 1 question answered) is displayed.
    // New accounts or users switching accounts should never see other users' in-progress tests.
    const activeDocs = rawAttempts.filter(doc => {
      // Must strictly belong to the current authenticated user
      const docUser = String(doc.userId || '').trim();
      if (!docUser || docUser === 'anonymous' || !validUserIds.has(docUser)) {
        return false;
      }

      const idStr = doc._id.toString();
      if (completedAttemptIds.has(idStr)) return false;

      // Filter out empty attempts: user must have answered at least 1 question
      const answersObj = doc.answers && typeof doc.answers === 'object' ? doc.answers : {};
      const hasAnsweredQuestions = Object.values(answersObj).some(val => {
        if (val === undefined || val === null || val === '') return false;
        if (Array.isArray(val) && val.length === 0) return false;
        return true;
      });

      if (!hasAnsweredQuestions) {
        return false;
      }

      const lastActiveTime = doc.updatedAt || doc.startedAt || doc.createdAt;
      if (lastActiveTime) {
        const time = new Date(lastActiveTime).getTime();
        if (!isNaN(time) && time < sevenDaysAgo.getTime()) {
          return false;
        }
      }

      return true;
    });

    if (activeDocs.length === 0) return [];

    // Lookup test titles from tests collection matching id or _id
    const testIds = [...new Set(activeDocs.map(a => a.testId || a.levelId).filter(Boolean))];
    const objectIds = testIds
      .filter(id => /^[0-9a-fA-F]{24}$/.test(id))
      .map(id => new ObjectId(id));

    const [tests, questionCounts] = await Promise.all([
      db.collection('tests').find({
        $or: [
          { id: { $in: testIds } },
          { _id: { $in: objectIds } }
        ]
      }, { projection: { id: 1, _id: 1, title: 1, name: 1, questionCount: 1, questionIds: 1 } }).toArray(),
      db.collection('questions').aggregate([
        { $match: { $or: [{ testId: { $in: testIds } }, { levelId: { $in: testIds } }] } },
        { $group: { _id: { $ifNull: ['$testId', '$levelId'] }, count: { $sum: 1 } } }
      ]).toArray()
    ]);

    const titleMap = new Map<string, string>();
    const countMap = new Map<string, number>();

    for (const q of questionCounts) {
      if (q._id) countMap.set(String(q._id), q.count);
    }

    for (const t of tests) {
      const title = t.title || t.name || '';
      if (t.id) titleMap.set(String(t.id), title);
      if (t._id) titleMap.set(t._id.toString(), title);

      const count = t.questionCount || (Array.isArray(t.questionIds) ? t.questionIds.length : 0);
      if (count) {
        if (t.id && !countMap.has(String(t.id))) countMap.set(String(t.id), count);
        if (t._id && !countMap.has(t._id.toString())) countMap.set(t._id.toString(), count);
      }
    }

    return activeDocs.map(doc => {
      const resolvedTestId = doc.testId || doc.levelId || '';
      return {
        ...doc,
        _id: doc._id.toString(),
        testId: resolvedTestId,
        levelId: resolvedTestId,
        status: doc.status || 'in_progress',
        testTitle: titleMap.get(resolvedTestId) || resolvedTestId,
        totalQuestions: countMap.get(resolvedTestId) || doc.totalQuestions || 0
      };
    }) as unknown as AttemptRecord[];
  }

  /**
   * Create and persist a graded quiz result
   */
  async createResult(data: ResultRecord): Promise<string | null> {
    const { db } = await connectToDatabase();
    const { _id, ...rest } = data;
    const resolvedTestId = (rest.testId || rest.levelId || '').trim();
    const resultDoc: any = {
      ...rest,
      testId: resolvedTestId,
      levelId: resolvedTestId,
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

    let query: any;
    if (ObjectId.isValid(cleanId) && cleanId.length === 24) {
      query = { $or: [{ _id: new ObjectId(cleanId) }, { _id: cleanId }, { attemptId: cleanId }] };
    } else {
      query = { $or: [{ _id: cleanId }, { attemptId: cleanId }] };
    }

    const doc = await db.collection('results').findOne(query);
    if (!doc) return null;

    const resolvedTestId = doc.testId || doc.levelId || '';
    return {
      ...doc,
      testId: resolvedTestId,
      levelId: resolvedTestId
    };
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

    const results = await db.collection('results')
      .find(orClauses.length > 1 ? { $or: orClauses } : { userId })
      .sort({ submittedAt: -1 })
      .toArray();

    return results.map(doc => {
      const resolvedTestId = doc.testId || doc.levelId || '';
      return {
        ...doc,
        testId: resolvedTestId,
        levelId: resolvedTestId
      };
    });
  }

  /**
   * Retrieve official leaderboard rankings for a test (flagged attempts are strictly excluded)
   */
  async getOfficialLeaderboard(testId: string, limit = 50): Promise<any[]> {
    const { db } = await connectToDatabase();
    return db.collection('results')
      .find({
        $or: [{ testId }, { levelId: testId }],
        flagged: { $ne: true },
        isOfficial: { $ne: false }
      })
      .sort({ totalScore: -1, submittedAt: 1 })
      .limit(limit)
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

    // 3. Query all results with base filters (strictly exclude flagged submissions by default)
    const resultsQuery: any = {};
    if (filter?.excludeFlagged !== false) {
      resultsQuery.flagged = { $ne: true };
      resultsQuery.isOfficial = { $ne: false };
    }

    const targetFilterTestId = filter?.testId || filter?.levelId;
    if (targetFilterTestId && targetFilterTestId !== 'all') {
      resultsQuery.$or = [
        { testId: targetFilterTestId },
        { levelId: targetFilterTestId }
      ];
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

      const resolvedTestId = doc.testId || doc.levelId || 'unknown';
      const testInfo = testMap[resolvedTestId] || { title: resolvedTestId, passingThreshold: 70 };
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
        testId: resolvedTestId,
        levelId: resolvedTestId,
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
          r.testId.toLowerCase().includes(searchLower) ||
          (r.levelId && r.levelId.toLowerCase().includes(searchLower)) ||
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

    const targetTestId = doc.testId || doc.levelId || '';
    const [testDoc, userDoc] = await Promise.all([
      db.collection('tests').findOne({
        $or: [
          { id: targetTestId },
          ...(ObjectId.isValid(targetTestId) ? [{ _id: new ObjectId(targetTestId) }] : [{ _id: targetTestId }])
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
      testId: targetTestId,
      levelId: targetTestId,
      testTitle: testDoc?.title || targetTestId,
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
    testId?: string;
    levelId?: string;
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
    const effectiveTestId = (data.testId || data.levelId || '').trim();
    const resultDoc = {
      userId: data.userId.trim(),
      testId: effectiveTestId,
      levelId: effectiveTestId,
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
      testId?: string;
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
    const effectiveTestId = data.testId || data.levelId;
    if (effectiveTestId !== undefined) {
      updateDoc.testId = effectiveTestId.trim();
      updateDoc.levelId = effectiveTestId.trim();
    }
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
