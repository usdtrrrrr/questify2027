// lib/repository/test-repository.ts — Tests, assessments, and curriculum management repository
import { ObjectId } from 'mongodb';
import { connectToDatabase } from './db';
import { TestSummary, LevelSummary } from './index';
import { slugify } from '../slugify';

export class MongoTestRepository {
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
          : ['test', 'train'],
        allowedUsers: (testDoc && Array.isArray(testDoc.allowedUsers))
          ? testDoc.allowedUsers
          : [],
        isPublished: testDoc ? testDoc.is_published !== false : true,
        createdBy: testDoc?.createdBy,
        creatorEmail: testDoc?.creatorEmail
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

    return tests.map(t => {
      const testId = t.id || t._id.toString();
      const qCount = qCountMap[testId] || (t.id ? qCountMap[t.id] : 0) || (t._id ? qCountMap[t._id.toString()] : 0) || (Array.isArray(t.questionIds) ? t.questionIds.length : 0);
      return {
        _id: t._id.toString(),
        id: testId,
        title: t.title,
        description: t.description || '',
        category: t.category || 'General',
        difficulty: t.difficulty || 'Medium',
        duration: t.duration || '40m',
        passing_threshold: t.passing_threshold ?? 75,
        is_published: !!t.is_published,
        allowedUsers: Array.isArray(t.allowedUsers) ? t.allowedUsers : [],
        allowedModes: (Array.isArray(t.allowedModes) && t.allowedModes.length > 0) ? t.allowedModes : ['test'],
        questionCount: qCount,
        submissionCount: sCountMap[testId] || (t.id ? sCountMap[t.id] : 0) || 0,
        createdBy: t.createdBy,
        creatorEmail: t.createdBy ? (userMap[t.createdBy] || 'Unknown User') : 'System',
        createdAt: t.createdAt
      };
    });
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

    if (!test) {
      // Check if questions exist for this levelId in questions collection
      let targetLevelId = id;
      let qCount = await db.collection('questions').countDocuments({ levelId: id });
      if (qCount === 0 && (id === 'level1' || id === 'level2')) {
        targetLevelId = `${id}_gm_1`;
        qCount = await db.collection('questions').countDocuments({ levelId: targetLevelId });
      }

      if (qCount > 0) {
        const match = targetLevelId.match(/level(\d+)_gm_(\d+)/);
        const title = match ? `Level ${match[1]}: GM ${match[2]}` : targetLevelId;
        return {
          _id: targetLevelId,
          id: targetLevelId,
          title,
          description: `Digital Literacy Assessment for ${title}`,
          category: 'Digital Literacy',
          difficulty: targetLevelId.includes('level2') ? 'Intermediate' : 'Beginner',
          duration: '40m',
          passing_threshold: 75,
          is_published: true,
          allowedUsers: [],
          allowedModes: ['test', 'train'],
          questionCount: qCount,
          createdAt: new Date()
        };
      }

      return null;
    }

    const testId = test.id || test._id.toString();
    const qCount = await db.collection('questions').countDocuments({
      $or: [
        { levelId: testId },
        { levelId: test._id.toString() }
      ]
    });

    return {
      _id: test._id.toString(),
      id: testId,
      title: test.title,
      description: test.description || '',
      category: test.category || 'General',
      difficulty: test.difficulty || 'Medium',
      duration: test.duration || '40m',
      passing_threshold: test.passing_threshold ?? 75,
      is_published: !!test.is_published,
      allowedUsers: Array.isArray(test.allowedUsers) ? test.allowedUsers : [],
      allowedModes: (Array.isArray(test.allowedModes) && test.allowedModes.length > 0) ? test.allowedModes : ['test', 'train'],
      questionCount: Math.max(qCount, Array.isArray(test.questionIds) ? test.questionIds.length : 0),
      createdBy: test.createdBy,
      creatorEmail: test.creatorEmail,
      createdAt: test.createdAt
    };
  }

  async findRawById(id: string): Promise<any | null> {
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
    return test;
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

    const cleanTitle = (rest.title || 'test').trim();
    const baseSlug = slugify(cleanTitle)
      .replace(/_\d{10,}$/, '')
      .slice(0, 30)
      .replace(/_+$/, '') || 'test';
    const testId = rest.id || `custom_${baseSlug}_${Date.now()}`;

    const newTest: any = {
      ...rest,
      id: testId,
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

  async deleteTestWithQuestions(id: string): Promise<{ testDeleted: boolean; questionsDeletedCount: number }> {
    const { db } = await connectToDatabase();
    const test = await this.findRawById(id);
    if (!test) {
      return { testDeleted: false, questionsDeletedCount: 0 };
    }

    const [testRes, qRes] = await Promise.all([
      db.collection('tests').deleteOne({ _id: test._id }),
      db.collection('questions').deleteMany({ levelId: test.id })
    ]);

    return {
      testDeleted: testRes.deletedCount > 0,
      questionsDeletedCount: qRes.deletedCount
    };
  }

  async duplicateTest(id: string, userId?: string): Promise<{ success: boolean; test?: any; error?: string }> {
    const { db } = await connectToDatabase();
    const sourceTest = await this.findRawById(id);
    if (!sourceTest) {
      return { success: false, error: 'Source test not found.' };
    }

    const newTitle = `${sourceTest.title || 'Test'} (Copy)`;
    const baseSlug = slugify(newTitle)
      .replace(/_\d{10,}$/, '')
      .slice(0, 30)
      .replace(/_+$/, '') || 'test_copy';
    const newLevelId = `custom_${baseSlug}_${Date.now()}`;

    const creator = userId || sourceTest.createdBy || '';
    const newTestDoc = {
      id: newLevelId,
      title: newTitle,
      description: sourceTest.description || '',
      category: sourceTest.category || 'General',
      difficulty: sourceTest.difficulty || 'Medium',
      duration: sourceTest.duration || '40m',
      passing_threshold: sourceTest.passing_threshold ?? 75,
      image_url: sourceTest.image_url || '',
      certificate_enabled: sourceTest.certificate_enabled ?? true,
      is_published: false, // default new copy to draft
      allowedUsers: Array.isArray(sourceTest.allowedUsers) ? sourceTest.allowedUsers : [],
      allowedModes: Array.isArray(sourceTest.allowedModes) ? sourceTest.allowedModes : ['test'],
      createdBy: creator,
      createdAt: new Date()
    };

    const insertResult = await db.collection('tests').insertOne(newTestDoc);

    // Duplicate questions
    const sourceQuestions = await db.collection('questions')
      .find({ levelId: sourceTest.id })
      .toArray();

    if (sourceQuestions.length > 0) {
      const clonedQuestions = sourceQuestions.map((q, idx) => {
        const { _id, ...rest } = q;
        return {
          ...rest,
          id: `${newLevelId}_q${idx + 1}_${Date.now()}`,
          levelId: newLevelId,
          createdAt: new Date()
        };
      });
      await db.collection('questions').insertMany(clonedQuestions);
    }

    return {
      success: true,
      test: {
        _id: insertResult.insertedId.toString(),
        ...newTestDoc,
        questionCount: sourceQuestions.length,
        submissionCount: 0
      }
    };
  }

  /**
   * Check if a user has access to a test based on allowedUsers and ownership
   */
  checkTestAccess(
    test: any,
    user: { userId?: string | null; userEmail?: string | null; username?: string | null; userRole?: string | null }
  ): boolean {
    if (!test) return false;

    const { userId, userEmail, username, userRole } = user;

    // Must be an authenticated user
    if (!userId && !userEmail && !username) {
      return false;
    }

    // Admins have access to all tests
    if (userRole === 'admin') return true;

    // The test creator (educator) always has access to their own tests
    if (userId && test.createdBy && String(test.createdBy) === String(userId)) {
      return true;
    }
    if (userEmail && test.creatorEmail && String(test.creatorEmail).toLowerCase() === String(userEmail).toLowerCase()) {
      return true;
    }

    // Otherwise, the account must be explicitly granted access in allowedUsers (by ID, email, or username)
    if (Array.isArray(test.allowedUsers) && test.allowedUsers.length > 0) {
      if (userId && test.allowedUsers.some((u: any) => String(u) === String(userId))) {
        return true;
      }
      if (userEmail && test.allowedUsers.some((u: any) => String(u).toLowerCase() === String(userEmail).toLowerCase())) {
        return true;
      }
      if (username) {
        const cleanTargetUsername = String(username).toLowerCase().replace(/^@/, '');
        if (test.allowedUsers.some((u: any) => String(u).toLowerCase().replace(/^@/, '') === cleanTargetUsername)) {
          return true;
        }
      }
    }

    // Account was not granted or added to this test
    return false;
  }

  async getAccessProfiles(allowedUsers: string[]): Promise<any[]> {
    if (!allowedUsers || allowedUsers.length === 0) return [];
    const { db } = await connectToDatabase();

    const objIds = allowedUsers.filter(uid => /^[0-9a-fA-F]{24}$/.test(uid)).map(uid => new ObjectId(uid));
    const foundUsers = await db.collection('users')
      .find({
        $or: [
          { _id: { $in: objIds } },
          { email: { $in: allowedUsers } }
        ]
      })
      .project({ _id: 1, email: 1, role: 1 })
      .toArray();

    return foundUsers.map(u => ({
      _id: u._id.toString(),
      email: u.email,
      role: u.role || 'user'
    }));
  }

  async attachQuestionsToTest(testId: string, questionIds: string[]): Promise<boolean> {
    const { db } = await connectToDatabase();
    if (!testId || !Array.isArray(questionIds) || questionIds.length === 0) {
      return false;
    }

    // 1. Resolve test document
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
      return false;
    }

    // Ensure testDoc has a valid id field in DB
    const targetLevelId = testDoc.id || `custom_test_${testDoc._id.toString()}`;
    if (!testDoc.id) {
      await db.collection('tests').updateOne(
        { _id: testDoc._id },
        { $set: { id: targetLevelId } }
      );
      testDoc.id = targetLevelId;
    }

    // 2. Find source questions from questions collection
    const objectIds = questionIds
      .filter(qid => typeof qid === 'string' && /^[0-9a-fA-F]{24}$/.test(qid))
      .map(qid => new ObjectId(qid));

    const sourceQuestions = await db.collection('questions').find({
      $or: [
        { id: { $in: questionIds } },
        { _id: { $in: objectIds } }
      ]
    }).toArray();

    // 3. Find existing questions already belonging to this test
    const existingInTest = await db.collection('questions').find({
      $or: [
        { levelId: targetLevelId },
        { levelId: testDoc._id.toString() }
      ]
    }).toArray();

    const existingSourceIds = new Set<string>();
    const existingTexts = new Set<string>();
    for (const eq of existingInTest) {
      if (eq.sourceQuestionId) existingSourceIds.add(String(eq.sourceQuestionId));
      if (eq.id) existingSourceIds.add(String(eq.id));
      if (eq.question_text) existingTexts.add(String(eq.question_text).trim().toLowerCase());
    }

    const newClonedQuestions: any[] = [];
    const newQuestionIdsToAdd: string[] = [...questionIds];

    for (const srcQ of sourceQuestions) {
      const srcId = String(srcQ.id || srcQ._id.toString());
      const srcText = String(srcQ.question_text || srcQ.text || '').trim().toLowerCase();

      // Check if already in test
      if (existingSourceIds.has(srcId) || (srcText && existingTexts.has(srcText))) {
        continue;
      }

      const cleanSlug = srcId.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 15);
      const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const newQuestionId = `${targetLevelId}_bank_${cleanSlug}_${uniqueSuffix}`;

      const cloned = {
        question_text: srcQ.question_text || srcQ.text || 'Untitled Question',
        text: srcQ.text || srcQ.question_text || 'Untitled Question',
        question_type: srcQ.question_type || srcQ.type || 'single_choice',
        type: srcQ.type || srcQ.question_type || 'single_choice',
        category: srcQ.category || testDoc.category || 'General',
        points: typeof srcQ.points === 'number' ? srcQ.points : 1,
        explanation: srcQ.explanation || '',
        image_url: srcQ.image_url || '',
        required: !!srcQ.required,
        levelId: targetLevelId,
        id: newQuestionId,
        sourceQuestionId: srcId,
        options: Array.isArray(srcQ.options) ? [...srcQ.options] : [],
        correct_answer: Array.isArray(srcQ.correct_answer)
          ? [...srcQ.correct_answer]
          : (srcQ.correct_answer !== undefined ? [srcQ.correct_answer] : []),
        statements: Array.isArray(srcQ.statements) ? [...srcQ.statements] : [],
        zones: Array.isArray(srcQ.zones) ? [...srcQ.zones] : [],
        classification_zones: Array.isArray(srcQ.classification_zones) ? [...srcQ.classification_zones] : [],
        classification_items: Array.isArray(srcQ.classification_items) ? [...srcQ.classification_items] : [],
        tags: Array.isArray(srcQ.tags) ? [...srcQ.tags] : [],
        createdBy: testDoc.createdBy || srcQ.createdBy,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      newClonedQuestions.push(cloned);
      newQuestionIdsToAdd.push(newQuestionId);
      existingSourceIds.add(srcId);
      if (srcText) existingTexts.add(srcText);
    }

    if (newClonedQuestions.length > 0) {
      await db.collection('questions').insertMany(newClonedQuestions);
    }

    // 4. Update the test's questionIds array
    await db.collection('tests').updateOne(
      { _id: testDoc._id },
      {
        $addToSet: { questionIds: { $each: newQuestionIdsToAdd } },
        $set: { updatedAt: new Date() }
      }
    );

    return true;
  }
}

export const testRepo = new MongoTestRepository();
