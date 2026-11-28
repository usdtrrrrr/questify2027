// lib/repository/test-repository.ts — Tests, assessments, and curriculum management repository
import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { ObjectId } from 'mongodb';
import { connectToDatabase } from './db';
import { TestSummary, LevelSummary } from './index';
import { checkPasscodeRateLimit, recordPasscodeAttempt } from '../rate-limiter';

export class MongoTestRepository {
  async listLevels(): Promise<LevelSummary[]> {
    const { db } = await connectToDatabase();

    const categories = [
      'Technology Basics',
      'Safety and Security',
      'Digital Citizenship',
      'Information Management',
      'Content Creation',
      'Communication',
      'Collaboration'
    ];

    const deletedDocs = await db.collection('deleted_tests').find({}).toArray();
    const deletedSet = new Set<string>();
    deletedDocs.forEach((d: any) => {
      if (d.testId) deletedSet.add(String(d.testId));
      if (d.testDocId) deletedSet.add(String(d.testDocId));
      if (d.mongoId) deletedSet.add(String(d.mongoId));
    });

    const [testsDocs, allQuestions] = await Promise.all([
      db.collection('tests').find({}).sort({ createdAt: -1, _id: -1 }).toArray(),
      db.collection('questions').find({}).project({ id: 1, _id: 1, levelId: 1, testId: 1, category: 1 }).toArray()
    ]);

    const questionByIdMap = new Map<string, any>();
    const questionsByLevelMap = new Map<string, any[]>();

    for (const q of allQuestions) {
      const qId = q.id || q._id.toString();
      questionByIdMap.set(qId, q);
      questionByIdMap.set(q._id.toString(), q);

      const lids = new Set<string>();
      if (q.levelId && typeof q.levelId === 'string') lids.add(q.levelId);
      if (q.testId && typeof q.testId === 'string') lids.add(q.testId);
      lids.forEach((lid) => {
        const list = questionsByLevelMap.get(lid) || [];
        list.push(q);
        questionsByLevelMap.set(lid, list);
      });
    }

    const seenTestIds = new Set<string>();
    const summaries: LevelSummary[] = [];

    for (const testDoc of testsDocs) {
      const testId = (testDoc.id || testDoc._id.toString()) as string;
      if (!testId || deletedSet.has(testId) || seenTestIds.has(testId)) continue;
      seenTestIds.add(testId);
      if (testDoc._id) seenTestIds.add(testDoc._id.toString());

      const qIdsFromTest: string[] = Array.isArray(testDoc.questionIds)
        ? testDoc.questionIds.map((qid: any) => String(qid)).filter(Boolean)
        : [];

      const matchedQuestionsMap = new Map<string, any>();
      for (const qid of qIdsFromTest) {
        const q = questionByIdMap.get(qid);
        if (q) {
          matchedQuestionsMap.set(q.id || q._id.toString(), q);
        }
      }

      // Legacy fallback: if questionIds is empty, check questions by levelId / testId
      if (qIdsFromTest.length === 0) {
        const byId = questionsByLevelMap.get(testId) || [];
        const byMongoId = testDoc._id ? (questionsByLevelMap.get(testDoc._id.toString()) || []) : [];
        [...byId, ...byMongoId].forEach((q) => {
          matchedQuestionsMap.set(q.id || q._id.toString(), q);
        });
      }

      const matchedQuestions = Array.from(matchedQuestionsMap.values());
      const questionCount = qIdsFromTest.length > 0 ? qIdsFromTest.length : matchedQuestions.length;

      const stats = categories
        .map((cat) => {
          const count = matchedQuestions.filter((q: any) => q.category === cat).length;
          return { name: cat, count };
        })
        .filter((s) => s.count > 0);

      const allowedUsers = Array.isArray(testDoc.allowedUsers) ? testDoc.allowedUsers : [];
      const allowedGroups = Array.isArray(testDoc.allowedGroups)
        ? testDoc.allowedGroups
        : Array.isArray(testDoc.groups)
        ? testDoc.groups
        : [];
      const allowedGroupIds = Array.isArray(testDoc.allowedGroupIds)
        ? testDoc.allowedGroupIds
        : allowedGroups;

      const hasUserOrGroupRestrictions = allowedUsers.length > 0 || allowedGroupIds.length > 0;
      const rawCode =
        testDoc.accessCode ||
        (Array.isArray(testDoc.accessCodes) && testDoc.accessCodes.length > 0
          ? typeof testDoc.accessCodes[0] === 'string'
            ? testDoc.accessCodes[0]
            : testDoc.accessCodes[0]?.code
          : '');
      const cleanCode = typeof rawCode === 'string' ? rawCode.trim() : '';

      const isExplicitPublic =
        testDoc.visibility === 'public' ||
        testDoc.accessControl === 'public' ||
        testDoc.isPublic === true;

      const isPublic = !hasUserOrGroupRestrictions && (isExplicitPublic || (!testDoc.visibility && !testDoc.accessControl && !cleanCode));

      const visibilityVal: 'public' | 'private' | 'code' = isPublic
        ? 'public'
        : testDoc.visibility === 'code' || cleanCode
        ? 'code'
        : testDoc.visibility || 'private';

      const tagsSet = new Set<string>();
      if (Array.isArray(testDoc.tags)) {
        testDoc.tags.forEach((t: any) => {
          if (typeof t === 'string' && t.trim()) tagsSet.add(t.trim());
        });
      }
      if (testDoc.level && typeof testDoc.level === 'string' && testDoc.level.trim()) {
        tagsSet.add(testDoc.level.trim());
      }
      if (testDoc.category && /^(LV\d+|dev)/i.test(testDoc.category.trim())) {
        tagsSet.add(testDoc.category.trim());
      }
      if (testDoc.grade_level && typeof testDoc.grade_level === 'string' && testDoc.grade_level.trim()) {
        tagsSet.add(testDoc.grade_level.trim());
      }
      if (/level1/i.test(testId)) tagsSet.add('LV1');
      if (/level2/i.test(testId)) tagsSet.add('LV2');
      if (/level3/i.test(testId)) tagsSet.add('LV3');

      const summary: LevelSummary = {
        id: testId,
        name: testDoc.title || testDoc.name || testId,
        questionCount,
        stats,
        category: testDoc.category || 'General',
        allowedModes:
          Array.isArray(testDoc.allowedModes) && testDoc.allowedModes.length > 0
            ? testDoc.allowedModes
            : ['test', 'train'],
        allowedUsers,
        allowedGroups,
        allowedGroupIds,
        accessControl: isPublic ? 'public' : testDoc.accessControl || 'restricted',
        isPublic,
        accessCode: cleanCode,
        visibility: visibilityVal,
        accessCodes: Array.isArray(testDoc.accessCodes) ? testDoc.accessCodes : [],
        tags: Array.from(tagsSet),
        isPublished: testDoc.is_published !== false && testDoc.isLive !== false,
        createdBy: testDoc.createdBy,
        creatorEmail: testDoc.creatorEmail,
        testCategory: testDoc.testCategory || '',
        categoryId: testDoc.categoryId ? String(testDoc.categoryId) : undefined,
        createdAt: testDoc.createdAt
      };

      if (testDoc.difficulty) summary.difficulty = testDoc.difficulty;
      if (testDoc.duration) summary.duration = testDoc.duration;
      if (testDoc.passing_threshold !== undefined) summary.passingThreshold = testDoc.passing_threshold;

      summaries.push(summary);
    }

    // Legacy compatibility: any levelId present in questions collection that has no document in tests collection
    for (const [legacyLevelId, qs] of questionsByLevelMap.entries()) {
      if (!legacyLevelId || deletedSet.has(legacyLevelId) || seenTestIds.has(legacyLevelId)) continue;
      seenTestIds.add(legacyLevelId);

      const stats = categories
        .map((cat) => ({
          name: cat,
          count: qs.filter((q: any) => q.category === cat).length
        }))
        .filter((s) => s.count > 0);

      const tagsSet = new Set<string>();
      if (/level1/i.test(legacyLevelId)) tagsSet.add('LV1');
      if (/level2/i.test(legacyLevelId)) tagsSet.add('LV2');
      if (/level3/i.test(legacyLevelId)) tagsSet.add('LV3');

      summaries.push({
        id: legacyLevelId,
        name: legacyLevelId,
        questionCount: qs.length,
        stats,
        allowedModes: ['test', 'train'],
        allowedUsers: [],
        allowedGroups: [],
        allowedGroupIds: [],
        accessControl: 'public',
        isPublic: true,
        accessCode: '',
        visibility: 'public',
        accessCodes: [],
        tags: Array.from(tagsSet),
        isPublished: true,
        testCategory: ''
      });
    }

    return summaries.sort((a, b) => a.name.localeCompare(b.name));
  }

  async ensureStandardAndActiveTests(db: any): Promise<void> {
    const deletedDocs = await db.collection('deleted_tests').find({}).toArray();
    const deletedSet = new Set<string>();
    deletedDocs.forEach((d: any) => {
      if (d.testId) deletedSet.add(d.testId);
      if (d.testDocId) deletedSet.add(d.testDocId);
      if (d.mongoId) deletedSet.add(d.mongoId);
    });

    const csvPath = path.join(process.cwd(), 'data/raw/QUESTIFY_DATABASE_-_Tests.csv');
    if (fs.existsSync(csvPath)) {
      try {
        const fileContent = fs.readFileSync(csvPath, 'utf8');
        const records = parse(fileContent, { columns: true, skip_empty_lines: true }) as any[];
        for (const r of records) {
          const testId = r.id;
          if (!testId || deletedSet.has(testId)) continue;

          const tagsSet = new Set<string>();
          if (r.tags) {
            r.tags.split(',').forEach((t: string) => { if (t.trim()) tagsSet.add(t.trim()); });
          }
          if (r.category && r.category.trim()) {
            tagsSet.add(r.category.trim());
          }
          if (r.grade_level && r.grade_level.trim()) {
            tagsSet.add(r.grade_level.trim());
          }

          const tags = Array.from(tagsSet);
          const category = r.subject || (r.category && !/^(LV\d+|dev)/i.test(r.category) ? r.category : 'Technology Basics');
          const qs = await db.collection('questions').find({ levelId: testId }).toArray();
          const qIds = qs.map((q: any) => q.id || q._id.toString());

          const existing = await db.collection('tests').findOne({ $or: [{ id: testId }, { _id: testId }] });
          const isTargetGmTest = ['level1_gm_1', 'level1_gm_2', 'level2_gm_1', 'level2_gm_2'].includes(testId);
          const adminUser = (await db.collection('users').findOne({ email: 'truongteach@gmail.com' })) || (await db.collection('users').findOne({ role: 'admin' }));

          if (!existing) {
            await db.collection('tests').insertOne({
              id: testId,
              title: r.title ? r.title.trim() : testId,
              description: r.description || `Assessment ${r.title || testId}`,
              category: category,
              tags: tags,
              difficulty: r.difficulty || 'Medium',
              duration: r.duration || '40m',
              passing_threshold: r.passing_threshold ? parseInt(r.passing_threshold, 10) : 75,
              is_published: true,
              visibility: 'public',
              allowedModes: ['train', 'test'],
              allowedUsers: [],
              accessCodes: [],
              questionIds: qIds,
              createdBy: adminUser ? adminUser._id.toString() : '6aa76181fb24f8fe2aac768c',
              creatorEmail: adminUser ? adminUser.email : 'truongteach@gmail.com',
              createdByName: 'Admin',
              createdByAdmin: true,
              createdAt: new Date(),
              updatedAt: new Date()
            });
          } else {
            const updates: any = {};
            if (!Array.isArray(existing.tags) || existing.tags.length === 0) {
              updates.tags = tags;
            }
            if (!existing.createdBy || !existing.creatorEmail) {
              updates.createdBy = adminUser ? adminUser._id.toString() : '6aa76181fb24f8fe2aac768c';
              updates.creatorEmail = adminUser ? adminUser.email : 'truongteach@gmail.com';
              updates.createdByName = 'Admin';
              updates.createdByAdmin = true;
            }
            if (Object.keys(updates).length > 0) {
              await db.collection('tests').updateOne(
                { _id: existing._id },
                { $set: updates }
              );
            }
          }
        }
      } catch (err) {
        console.error('Failed to sync CSV tests:', err);
      }
    }

    // Auto-sync any tests that have questions in the questions collection
    const levelsInQuestions = await db.collection('questions').distinct('levelId');
    const testIdsInQuestions = await db.collection('questions').distinct('testId');
    const allQuestionLevelIds = Array.from(new Set([...levelsInQuestions, ...testIdsInQuestions])).filter(Boolean);

    for (const lid of allQuestionLevelIds) {
      if (!lid || deletedSet.has(lid)) continue;
      const exists = await db.collection('tests').findOne({ $or: [{ id: lid }, { _id: lid }] });
      if (!exists) {
        let existsById = null;
        if (/^[0-9a-fA-F]{24}$/.test(lid)) {
          try {
            existsById = await db.collection('tests').findOne({ _id: new ObjectId(lid) });
          } catch (e) {}
        }
        if (existsById) continue;

        const qs = await db.collection('questions').find({ $or: [{ levelId: lid }, { testId: lid }] }).toArray();
        if (qs.length === 0) continue;

        const cleanTitle = lid.startsWith('custom_test_') ? `Custom Test (${lid.slice(12, 20)})` : lid;
        const qSample = qs[0];
        const tags: string[] = [];
        if (/level1/i.test(lid)) tags.push('LV1');
        if (/level2/i.test(lid)) tags.push('LV2');

        await db.collection('tests').insertOne({
          id: lid,
          title: cleanTitle,
          description: `Assessment for ${cleanTitle}`,
          category: qSample?.category || 'Technology Basics',
          tags,
          difficulty: 'Medium',
          duration: '40m',
          passing_threshold: 75,
          is_published: true,
          visibility: 'public',
          allowedModes: ['train', 'test'],
          allowedUsers: [],
          accessCodes: [],
          questionIds: qs.map((q: any) => q.id || q._id.toString()),
          createdBy: '6aa76181fb24f8fe2aac768c',
          creatorEmail: 'truongteach@gmail.com',
          createdByName: 'Admin',
          createdByAdmin: true,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
    }
  }

  async listTests(filter?: { createdBy?: string }): Promise<TestSummary[]> {
    const { db } = await connectToDatabase();
    await this.ensureStandardAndActiveTests(db);

    const query: any = {};
    if (filter?.createdBy) {
      let isFilterAdmin = false;
      let adminIds: string[] = [];

      try {
        const caller = await db.collection('users').findOne({
          $or: [
            ...(ObjectId.isValid(filter.createdBy) ? [{ _id: new ObjectId(filter.createdBy) }] : []),
            { email: filter.createdBy },
            { id: filter.createdBy }
          ]
        });
        if (caller?.role === 'admin' || filter.createdBy === 'admin') {
          isFilterAdmin = true;
          const adminUsers = await db.collection('users').find({ role: 'admin' }).toArray();
          adminIds = adminUsers.map((u: any) => u._id.toString());
        }
      } catch (e) {}

      if (isFilterAdmin) {
        query.$or = [
          { createdBy: { $in: [...adminIds, 'admin', filter.createdBy] } },
          { creatorEmail: { $regex: /admin|dollar|truong/i } },
          { id: { $in: ['level1_gm_1', 'level1_gm_2', 'level2_gm_1', 'level2_gm_2'] } },
          { createdByAdmin: true }
        ];
      } else {
        query.createdBy = filter.createdBy;
      }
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
      const qCount = (Array.isArray(t.questionIds) && t.questionIds.length > 0)
        ? t.questionIds.length
        : (qCountMap[testId] || (t.id ? qCountMap[t.id] : 0) || (t._id ? qCountMap[t._id.toString()] : 0) || 0);
      const isExplicitPublic = t.visibility === 'public' || t.accessControl === 'public' || t.isPublic === true;
      const cleanAccessCode = t.accessCode || (Array.isArray(t.accessCodes) && t.accessCodes.length > 0 ? t.accessCodes[0]?.code : '');
      const hasUserOrGroupRestrictions = (Array.isArray(t.allowedUsers) && t.allowedUsers.length > 0) || (Array.isArray(t.allowedGroups) && t.allowedGroups.length > 0) || (Array.isArray(t.allowedGroupIds) && t.allowedGroupIds.length > 0);
      const hasRestrictions = !!cleanAccessCode || hasUserOrGroupRestrictions;
      const isPublic = !hasUserOrGroupRestrictions && (isExplicitPublic || !hasRestrictions);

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
        accessControl: isPublic ? 'public' : 'restricted',
        isPublic,
        accessCode: cleanAccessCode,
        visibility: isPublic ? 'public' : (t.visibility || (cleanAccessCode ? 'code' : 'private')),
        accessCodes: Array.isArray(t.accessCodes) ? t.accessCodes : (cleanAccessCode ? [{ code: cleanAccessCode, name: 'Default Access Code' }] : []),
        tags: Array.isArray(t.tags) ? t.tags : [],
        allowedUsers: Array.isArray(t.allowedUsers) ? t.allowedUsers : [],
        allowedGroups: Array.isArray(t.allowedGroups) ? t.allowedGroups : (Array.isArray(t.groups) ? t.groups : []),
        allowedGroupIds: Array.isArray(t.allowedGroupIds) ? t.allowedGroupIds : (Array.isArray(t.allowedGroups) ? t.allowedGroups : (Array.isArray(t.groups) ? t.groups : [])),
        allowedModes: (Array.isArray(t.allowedModes) && t.allowedModes.length > 0) ? t.allowedModes : ['test'],
        questionCount: qCount,
        submissionCount: sCountMap[testId] || (t.id ? sCountMap[t.id] : 0) || 0,
        createdBy: t.createdBy,
        creatorEmail: t.createdBy ? (userMap[t.createdBy] || t.creatorEmail || (t.createdBy.includes('@') ? t.createdBy : 'Admin')) : (t.creatorEmail || 'System'),
        testCategory: t.testCategory || '',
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
      test = await db.collection('tests').findOne({ _id: id as any });
    }

    if (!test) {
      // Check if questions exist for this levelId in questions collection
      let targetLevelId = id;
      let qCount = await db.collection('questions').countDocuments({
        $or: [{ levelId: id }, { testId: id }]
      });
      if (qCount === 0 && (id === 'level1' || id === 'level2')) {
        targetLevelId = `${id}_gm_1`;
        qCount = await db.collection('questions').countDocuments({
          $or: [{ levelId: targetLevelId }, { testId: targetLevelId }]
        });
      }

      if (qCount > 0) {
        const cleanTitle = targetLevelId.startsWith('custom_test_')
          ? `Custom Test (${targetLevelId.slice(12, 20)})`
          : targetLevelId;
        const tags: string[] = [];
        if (/level1/i.test(targetLevelId)) tags.push('LV1');
        if (/level2/i.test(targetLevelId)) tags.push('LV2');

        return {
          _id: targetLevelId,
          id: targetLevelId,
          title: cleanTitle,
          description: `Assessment for ${cleanTitle}`,
          category: 'Technology Basics',
          tags,
          difficulty: targetLevelId.includes('level2') ? 'Intermediate' : 'Beginner',
          duration: '40m',
          passing_threshold: 75,
          is_published: true,
          visibility: 'public',
          accessCodes: [],
          allowedUsers: [],
          allowedModes: ['test', 'train'],
          questionCount: qCount,
          testCategory: '',
          createdAt: new Date()
        };
      }

      return null;
    }

    const testId = test.id || test._id.toString();
    const qCount = await db.collection('questions').countDocuments({
      $or: [
        { levelId: testId },
        { testId: testId },
        { levelId: test._id.toString() },
        { testId: test._id.toString() }
      ]
    });

    const isExplicitPublic = test.visibility === 'public' || test.accessControl === 'public' || test.isPublic === true;
    const cleanAccessCode = test.accessCode || (Array.isArray(test.accessCodes) && test.accessCodes.length > 0 ? (typeof test.accessCodes[0] === 'string' ? test.accessCodes[0] : test.accessCodes[0]?.code) : '');
    const hasUserOrGroupRestrictions = (Array.isArray(test.allowedUsers) && test.allowedUsers.length > 0) || (Array.isArray(test.allowedGroups) && test.allowedGroups.length > 0) || (Array.isArray(test.allowedGroupIds) && test.allowedGroupIds.length > 0);
    const hasRestrictions = !!cleanAccessCode || hasUserOrGroupRestrictions;
    const isPublic = !hasUserOrGroupRestrictions && (isExplicitPublic || !hasRestrictions);

    return {
      _id: test._id.toString(),
      id: testId,
      title: test.title || testId,
      description: test.description || '',
      category: test.category || 'General',
      difficulty: test.difficulty || 'Medium',
      duration: test.duration || '40m',
      passing_threshold: test.passing_threshold ?? 75,
      is_published: test.is_published !== false,
      accessControl: isPublic ? 'public' : 'restricted',
      isPublic,
      accessCode: cleanAccessCode,
      visibility: isPublic ? 'public' : (test.visibility || (cleanAccessCode ? 'code' : 'private')),
      accessCodes: Array.isArray(test.accessCodes) ? test.accessCodes : (cleanAccessCode ? [{ code: cleanAccessCode, name: 'Default Access Code' }] : []),
      tags: Array.isArray(test.tags) ? test.tags : [],
      allowedUsers: Array.isArray(test.allowedUsers) ? test.allowedUsers : [],
      allowedGroups: Array.isArray(test.allowedGroups) ? test.allowedGroups : (Array.isArray(test.groups) ? test.groups : []),
      allowedGroupIds: Array.isArray(test.allowedGroupIds) ? test.allowedGroupIds : (Array.isArray(test.allowedGroups) ? test.allowedGroups : (Array.isArray(test.groups) ? test.groups : [])),
      allowedModes: (Array.isArray(test.allowedModes) && test.allowedModes.length > 0) ? test.allowedModes : ['test', 'train'],
      questionCount: Math.max(qCount, Array.isArray(test.questionIds) ? test.questionIds.length : 0),
      createdBy: test.createdBy,
      creatorEmail: test.creatorEmail,
      testCategory: test.testCategory || '',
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
    if (!test) {
      await this.ensureStandardAndActiveTests(db);
      if (/^[0-9a-fA-F]{24}$/.test(id)) {
        try {
          test = await db.collection('tests').findOne({ _id: new ObjectId(id) });
        } catch (e) {}
      }
      if (!test) {
        test = await db.collection('tests').findOne({ id });
      }
    }
    return test;
  }

  async createTest(data: Partial<TestSummary> & Record<string, any>): Promise<TestSummary> {
    const { db } = await connectToDatabase();
    const { _id, ...rest } = data;

    let validModes: string[] = ['test'];
    if (Array.isArray(rest.allowedModes)) {
      const filtered = rest.allowedModes.filter((m: any) => m === 'train' || m === 'test' || m === 'perfect');
      if (filtered.length > 0) {
        validModes = Array.from(new Set(filtered));
      }
    }

    let validAccessCodes: any[] = [];
    if (Array.isArray(rest.accessCodes)) {
      validAccessCodes = rest.accessCodes.map((ac: any) => ({
        code: String(ac.code || '').trim(),
        name: String(ac.name || '').trim(),
        expiresAt: ac.expiresAt ? new Date(ac.expiresAt) : null
      })).filter((ac: any) => ac.code);
    }

    let cleanAccessCode = typeof rest.accessCode === 'string' ? rest.accessCode.trim().toUpperCase() : '';
    if (cleanAccessCode) {
      const conflict = await this.findConflictingTestByAccessCode(cleanAccessCode);
      if (conflict) {
        throw new Error("Passcode đã được dùng, chọn mã khác");
      }
    }
    if (cleanAccessCode && !validAccessCodes.some(ac => ac.code.toUpperCase() === cleanAccessCode)) {
      validAccessCodes.push({ code: cleanAccessCode, name: 'Default Access Code', createdAt: new Date() });
    }

    let validVisibility: 'public' | 'private' | 'code' = cleanAccessCode ? 'code' : 'public';
    if (rest.visibility === 'public' || rest.visibility === 'private' || rest.visibility === 'code') {
      validVisibility = rest.visibility;
    }

    let validTags: string[] = [];
    if (Array.isArray(rest.tags)) {
      validTags = rest.tags
        .filter((t: any) => typeof t === 'string' && t.trim().length > 0)
        .map((t: string) => t.trim());
    }

    const testId = rest.id || ('test_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5));

    const newTest: any = {
      ...rest,
      id: testId,
      accessCode: cleanAccessCode,
      visibility: validVisibility,
      accessControl: validVisibility === 'public' ? 'public' : 'restricted',
      isPublic: validVisibility === 'public',
      accessCodes: validAccessCodes,
      tags: validTags,
      allowedUsers: Array.isArray(rest.allowedUsers) ? rest.allowedUsers : [],
      allowedGroups: Array.isArray(rest.allowedGroups) ? rest.allowedGroups : (Array.isArray(rest.groups) ? rest.groups : []),
      allowedGroupIds: Array.isArray(rest.allowedGroupIds) ? rest.allowedGroupIds : (Array.isArray(rest.allowedGroups) ? rest.allowedGroups : (Array.isArray(rest.groups) ? rest.groups : [])),
      allowedModes: validModes,
      testCategory: typeof rest.testCategory === 'string' ? rest.testCategory.trim() : '',
      createdAt: rest.createdAt || new Date()
    };

    const result = await db.collection('tests').insertOne(newTest);

    // Clear any previous tombstone if recreating
    if (testId) {
      await db.collection('deleted_tests').deleteMany({
        $or: [{ testId: testId }, { testDocId: testId }]
      });
    }

    return {
      _id: result.insertedId.toString(),
      ...newTest
    } as TestSummary;
  }

  async updateTest(id: string, data: Partial<TestSummary> & Record<string, any>): Promise<boolean> {
    const { db } = await connectToDatabase();
    const orConditions: any[] = [{ id: id }, { _id: id }];
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      try {
        orConditions.push({ _id: new ObjectId(id) });
      } catch (e) {}
    }
    const query = { $or: orConditions };

    const updateData: any = { ...data };
    updateData.updatedAt = new Date();

    if ('allowedUsers' in data && !Array.isArray(data.allowedUsers)) {
      updateData.allowedUsers = [];
    }

    if ('allowedGroups' in data && !Array.isArray(data.allowedGroups)) {
      updateData.allowedGroups = [];
    }

    if ('allowedGroupIds' in data && !Array.isArray(data.allowedGroupIds)) {
      updateData.allowedGroupIds = [];
    }
    if ('allowedGroupIds' in data && !('allowedGroups' in data)) {
      updateData.allowedGroups = updateData.allowedGroupIds;
    }

    if ('accessCode' in data) {
      const codeStr = typeof data.accessCode === 'string' ? data.accessCode.trim().toUpperCase() : '';
      if (codeStr) {
        const conflict = await this.findConflictingTestByAccessCode(codeStr, id);
        if (conflict) {
          throw new Error("Passcode đã được dùng, chọn mã khác");
        }
      }
      updateData.accessCode = codeStr;
      if (codeStr) {
        if (!updateData.accessCodes || !Array.isArray(updateData.accessCodes) || updateData.accessCodes.length === 0) {
          updateData.accessCodes = [{ code: codeStr, name: 'Default Access Code', createdAt: new Date() }];
        }
        if (!('visibility' in data)) {
          updateData.visibility = 'code';
          updateData.accessControl = 'restricted';
          updateData.isPublic = false;
        }
      } else if (!('visibility' in data) && (!updateData.accessCodes || updateData.accessCodes.length === 0)) {
        updateData.visibility = 'public';
        updateData.accessControl = 'public';
        updateData.isPublic = true;
      }
    }

    if ('visibility' in data) {
      if (data.visibility === 'public' || data.visibility === 'private' || data.visibility === 'code') {
        updateData.visibility = data.visibility;
        updateData.isPublic = data.visibility === 'public';
        updateData.accessControl = data.visibility === 'public' ? 'public' : 'restricted';
      } else {
        updateData.visibility = 'private';
      }
    }

    if ('accessCodes' in data) {
      if (Array.isArray(data.accessCodes)) {
        updateData.accessCodes = data.accessCodes.map((ac: any) => ({
          code: String(ac.code || '').trim(),
          name: String(ac.name || '').trim(),
          expiresAt: ac.expiresAt ? new Date(ac.expiresAt) : null
        })).filter((ac: any) => ac.code);
      } else {
        updateData.accessCodes = [];
      }
    }

    if ('allowedModes' in data) {
      if (Array.isArray(data.allowedModes)) {
        const filtered = data.allowedModes.filter((m: any) => m === 'train' || m === 'test' || m === 'perfect');
        updateData.allowedModes = filtered.length > 0 ? Array.from(new Set(filtered)) : ['test'];
      } else {
        updateData.allowedModes = ['test'];
      }
    }

    if ('tags' in data) {
      if (Array.isArray(data.tags)) {
        updateData.tags = data.tags
          .filter((t: any) => typeof t === 'string' && t.trim().length > 0)
          .map((t: string) => t.trim());
      } else {
        updateData.tags = [];
      }
    }

    let result = await db.collection('tests').updateOne(query, { $set: updateData });
    if (result.matchedCount > 0 || result.modifiedCount > 0) {
      return true;
    }

    // If not matched, try ensuring standard/active tests first then retry
    await this.ensureStandardAndActiveTests(db);
    result = await db.collection('tests').updateOne(query, { $set: updateData });
    if (result.matchedCount > 0 || result.modifiedCount > 0) {
      return true;
    }

    // If still not matched, check if questions exist for this test and upsert
    const qs = await db.collection('questions').find({ $or: [{ levelId: id }, { testId: id }] }).toArray();
    if (qs.length > 0) {
      const cleanTitle = id.startsWith('custom_test_') ? `Custom Test (${id.slice(12, 20)})` : id;
      const created = await this.createTest({
        id: id,
        title: cleanTitle,
        description: `Assessment for ${cleanTitle}`,
        category: qs[0]?.category || 'Technology Basics',
        tags: [],
        difficulty: 'Medium',
        duration: '40m',
        passing_threshold: 75,
        is_published: true,
        visibility: 'public',
        ...updateData
      });
      return !!created;
    }

    return false;
  }

  async deleteTestWithQuestions(id: string): Promise<{ testDeleted: boolean; questionsDeletedCount: number }> {
    const { db } = await connectToDatabase();
    // Look up test without triggering recreation
    let test: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      try {
        test = await db.collection('tests').findOne({ _id: new ObjectId(id) });
      } catch (e) {}
    }
    if (!test) {
      test = await db.collection('tests').findOne({ id });
    }

    const testId = test?.id || id;
    const mongoId = test?._id ? test._id.toString() : (/^[0-9a-fA-F]{24}$/.test(id) ? id : null);

    // Save tombstone in deleted_tests collection to permanently block auto-resurrection
    const identifiers = new Set<string>();
    if (testId) identifiers.add(testId);
    if (mongoId) identifiers.add(mongoId);
    if (id) identifiers.add(id);

    for (const ident of identifiers) {
      await db.collection('deleted_tests').updateOne(
        { testId: ident },
        {
          $set: {
            testId: ident,
            testDocId: testId,
            mongoId: mongoId,
            title: test?.title || '',
            deletedAt: new Date()
          }
        },
        { upsert: true }
      );
    }

    // Build test document deletion criteria
    const testDeleteQueries: any[] = [];
    if (mongoId) {
      try {
        testDeleteQueries.push({ _id: new ObjectId(mongoId) });
      } catch (e) {}
    }
    if (testId) {
      testDeleteQueries.push({ id: testId });
    }
    if (id && id !== testId && id !== mongoId) {
      testDeleteQueries.push({ id });
    }

    const testFilter = testDeleteQueries.length === 1 ? testDeleteQueries[0] : { $or: testDeleteQueries };

    // Build questions deletion criteria:
    // Questions can reference the test via levelId OR testId (using either the slug ID, mongo ID, or original parameter)
    const questionConditions: any[] = [];
    const allKnownIds = Array.from(identifiers);
    for (const kid of allKnownIds) {
      questionConditions.push({ levelId: kid }, { testId: kid });
    }
    if (test?.questionIds && Array.isArray(test.questionIds) && test.questionIds.length > 0) {
      questionConditions.push({ id: { $in: test.questionIds } });
    }

    const questionFilter = questionConditions.length === 1 ? questionConditions[0] : { $or: questionConditions };

    // Build results deletion criteria:
    const resultsConditions: any[] = [];
    for (const kid of allKnownIds) {
      resultsConditions.push({ levelId: kid }, { testId: kid });
    }
    const resultsFilter = resultsConditions.length === 1 ? resultsConditions[0] : { $or: resultsConditions };

    const [testRes, qRes] = await Promise.all([
      db.collection('tests').deleteMany(testFilter),
      db.collection('questions').updateMany(questionFilter, {
        $unset: { testId: '', levelId: '' }
      }),
      db.collection('results').deleteMany(resultsFilter)
    ]);

    return {
      testDeleted: testRes.deletedCount > 0,
      questionsDeletedCount: 0
    };
  }

  async deleteTest(id: string): Promise<boolean> {
    const res = await this.deleteTestWithQuestions(id);
    return res.testDeleted;
  }

  async duplicateTest(id: string, userId?: string): Promise<{ success: boolean; test?: any; error?: string }> {
    const { db } = await connectToDatabase();
    const sourceTest = await this.findRawById(id);
    if (!sourceTest) {
      return { success: false, error: 'Source test not found.' };
    }

    const newTitle = `${sourceTest.title || 'Test'} (Copy)`;
    const newLevelId = 'test_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);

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
      visibility: 'private',
      accessCode: '',
      accessCodes: [],
      tags: Array.isArray(sourceTest.tags) ? sourceTest.tags : [],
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
   * Optimized 6-Layer Access Evaluation Hierarchy:
   * 1. Live / Preview-Admin: Test not live -> only Admin/Creator with preview=true (or admin/creator) can enter; others blocked immediately.
   * 2. Admin & Creator Ownership: system admin or test creator (createdBy/creatorEmail) has full access.
   * 3. Allowed Users: user explicitly in test.allowedUsers (userId, userEmail, username).
   * 4. Allowed Groups: user's group/class in test.allowedGroupIds, test.allowedGroups, test.groups.
   * 5. Access-Code (Passcode) with Rate Limiting: 5 failed attempts locks for 60s (escalating for repeated offenses).
   * 6. Public Access: test.visibility === 'public', test.accessControl === 'public', test.isPublic === true, or built-in unrestricted.
   */
  async evaluateTestAccess(
    test: any,
    user: {
      userId?: string | null;
      userEmail?: string | null;
      username?: string | null;
      userRole?: string | null;
      gradeLevel?: string | null;
      schoolName?: string | null;
      groups?: string[] | null;
      groupIds?: string[] | null;
      group?: string | null;
      isGuest?: boolean;
      guestName?: string | null;
      guestSessionId?: string | null;
    },
    providedCode?: string,
    options?: {
      ip?: string;
      preview?: boolean;
      mode?: 'test' | 'train' | 'perfect';
    }
  ): Promise<{
    allowed: boolean;
    reason: 'ok' | 'test_not_live' | 'passcode_rate_limited' | 'passcode_invalid' | 'restricted';
    message?: string;
    retryAfterSeconds?: number;
    remainingAttempts?: number;
  }> {
    if (!test) {
      return { allowed: false, reason: 'restricted', message: 'Test not found' };
    }

    const { userId, userEmail, username, userRole } = user || {};
    const isAdmin = userRole === 'admin';
    const isCreator = Boolean(
      (userId && test.createdBy && String(test.createdBy) === String(userId)) ||
      (userEmail && test.creatorEmail && String(test.creatorEmail).toLowerCase() === String(userEmail).toLowerCase())
    );

    // 1. LIVE / PREVIEW CHECK
    const isLive = test.is_published !== false && test.isLive !== false && test.isPublished !== false;
    if (!isLive) {
      if (isAdmin || isCreator) {
        // Admin or creator can view test via preview or edit
        return { allowed: true, reason: 'ok' };
      }
      // Normal students / guests are strictly blocked from unpublished tests
      return {
        allowed: false,
        reason: 'test_not_live',
        message: 'Đề thi hiện đang tạm ẩn (chưa Live). Vui lòng quay lại sau.'
      };
    }

    // 2. ADMIN & CREATOR OWNERSHIP
    if (isAdmin || isCreator) {
      return { allowed: true, reason: 'ok' };
    }

    // 3. ALLOWED USERS (Explicit whitelist)
    if (Array.isArray(test.allowedUsers) && test.allowedUsers.length > 0) {
      if (userId && test.allowedUsers.some((u: any) => String(u) === String(userId))) {
        return { allowed: true, reason: 'ok' };
      }
      if (userEmail && test.allowedUsers.some((u: any) => String(u).toLowerCase() === String(userEmail).toLowerCase())) {
        return { allowed: true, reason: 'ok' };
      }
      if (username) {
        const cleanTargetUsername = String(username).toLowerCase().replace(/^@/, '');
        if (test.allowedUsers.some((u: any) => String(u).toLowerCase().replace(/^@/, '') === cleanTargetUsername)) {
          return { allowed: true, reason: 'ok' };
        }
      }
    }

    // 4. ALLOWED GROUPS / COHORTS
    const testGroupIds = [
      ...(Array.isArray(test.allowedGroupIds) ? test.allowedGroupIds : []),
      ...(Array.isArray(test.allowedGroups) ? test.allowedGroups : []),
      ...(Array.isArray(test.groups) ? test.groups : [])
    ].map(g => String(g).trim()).filter(Boolean);

    if (testGroupIds.length > 0) {
      const userGroupCandidates: string[] = [
        ...(Array.isArray(user?.groups) ? user.groups : []),
        ...(Array.isArray(user?.groupIds) ? user.groupIds : []),
        user?.group || '',
        user?.gradeLevel || '',
        user?.schoolName || ''
      ].filter(Boolean).map(g => String(g).trim().toLowerCase());

      const hasDirectGroupMatch = testGroupIds.some((tg: any) =>
        userGroupCandidates.includes(String(tg).trim().toLowerCase())
      );

      if (hasDirectGroupMatch) {
        return { allowed: true, reason: 'ok' };
      }

      if (userEmail) {
        try {
          const { groupRepo } = await import('./group-repository');
          const studentGroupIds = await groupRepo.getGroupIdsForStudent(userEmail);
          const hasDbGroupMatch = testGroupIds.some(tg =>
            studentGroupIds.some(sg => sg.toLowerCase() === tg.toLowerCase())
          );
          if (hasDbGroupMatch) {
            return { allowed: true, reason: 'ok' };
          }
        } catch (err) {
          // ignore group fetch error
        }
      }
    }

    // 5. ACCESS CODE / PASSCODE (WITH RATE LIMITING)
    if (providedCode) {
      const clientIp = options?.ip || '127.0.0.1';
      const testKey = String(test.id || test._id || 'test');
      const rateLimitUserId =
        !user?.isGuest && !String(user?.userId || '').startsWith('guest_')
          ? (user?.userId || user?.userEmail || user?.username || null)
          : null;

      const rateLimit = checkPasscodeRateLimit(clientIp, testKey, rateLimitUserId);
      if (!rateLimit.allowed) {
        return {
          allowed: false,
          reason: 'passcode_rate_limited',
          retryAfterSeconds: rateLimit.retryAfterSeconds,
          remainingAttempts: 0,
          message: `Bạn đã nhập sai mã passcode quá 5 lần. Tạm thời bị khóa trong ${rateLimit.retryAfterSeconds} giây.`
        };
      }

      const cleanProvidedCode = String(providedCode).trim().toLowerCase();
      let isCodeValid = false;

      // Check single accessCode
      if (test.accessCode && String(test.accessCode).trim().toLowerCase() === cleanProvidedCode) {
        isCodeValid = true;
      } else if (test.access_code && String(test.access_code).trim().toLowerCase() === cleanProvidedCode) {
        isCodeValid = true;
      } else if (test.code && String(test.code).trim().toLowerCase() === cleanProvidedCode) {
        isCodeValid = true;
      }

      // Check accessCodes array
      if (!isCodeValid && Array.isArray(test.accessCodes) && test.accessCodes.length > 0) {
        const matched = test.accessCodes.find((ac: any) => {
          if (!ac) return false;
          const codeVal = typeof ac === 'string' ? ac : ac.code;
          return codeVal && String(codeVal).trim().toLowerCase() === cleanProvidedCode;
        });
        if (matched) {
          if (typeof matched === 'string' || !matched.expiresAt) {
            isCodeValid = true;
          } else {
            const exp = new Date(matched.expiresAt);
            if (isNaN(exp.getTime()) || exp.getTime() > Date.now()) {
              isCodeValid = true;
            }
          }
        }
      }

      // Check legacy access_codes array
      if (!isCodeValid && Array.isArray(test.access_codes) && test.access_codes.length > 0) {
        const matched = test.access_codes.find((ac: any) => {
          if (!ac) return false;
          const codeVal = typeof ac === 'string' ? ac : ac.code;
          return codeVal && String(codeVal).trim().toLowerCase() === cleanProvidedCode;
        });
        if (matched) isCodeValid = true;
      }

      // Check test id or tags
      if (!isCodeValid) {
        if (test.id && String(test.id).trim().toLowerCase() === cleanProvidedCode) {
          isCodeValid = true;
        } else if (Array.isArray(test.tags) && test.tags.some((t: any) => String(t).trim().toLowerCase() === cleanProvidedCode)) {
          isCodeValid = true;
        }
      }

      if (isCodeValid) {
        recordPasscodeAttempt(clientIp, testKey, true, rateLimitUserId); // reset rate limit on success
        return { allowed: true, reason: 'ok' };
      } else {
        const attemptResult = recordPasscodeAttempt(clientIp, testKey, false, rateLimitUserId);
        return {
          allowed: false,
          reason: 'passcode_invalid',
          retryAfterSeconds: attemptResult.retryAfterSeconds,
          remainingAttempts: attemptResult.remainingAttempts,
          message: attemptResult.locked
            ? `Mã truy cập không chính xác. Bạn đã nhập sai 5 lần và bị khóa trong ${attemptResult.retryAfterSeconds} giây.`
            : `Mã truy cập không chính xác. Còn lại ${attemptResult.remainingAttempts} lần thử.`
        };
      }
    }

    // 6. PUBLIC ACCESS (Ignored if allowedUsers or allowedGroupIds is non-empty)
    const hasUserOrGroupRestrictions =
      (Array.isArray(test.allowedUsers) && test.allowedUsers.length > 0) ||
      testGroupIds.length > 0;

    if (!hasUserOrGroupRestrictions) {
      const isPublic =
        test.visibility === 'public' ||
        test.accessControl === 'public' ||
        test.isPublic === true;

      const isBuiltInOrUnrestricted =
        !test.visibility &&
        !test.accessControl &&
        (!test.accessCodes || test.accessCodes.length === 0) &&
        !test.accessCode;

      if (isPublic || isBuiltInOrUnrestricted) {
        return { allowed: true, reason: 'ok' };
      }
    }

    return {
      allowed: false,
      reason: 'restricted',
      message: 'Bạn không có quyền truy cập bài thi này. Vui lòng liên hệ giáo viên hoặc nhập mã truy cập.'
    };
  }

  async checkTestAccessAsync(
    test: any,
    user: {
      userId?: string | null;
      userEmail?: string | null;
      username?: string | null;
      userRole?: string | null;
      gradeLevel?: string | null;
      schoolName?: string | null;
      groups?: string[] | null;
      groupIds?: string[] | null;
      group?: string | null;
      isGuest?: boolean;
      guestName?: string | null;
      guestSessionId?: string | null;
    },
    providedCode?: string,
    options?: {
      ip?: string;
      preview?: boolean;
      mode?: 'test' | 'train' | 'perfect';
    }
  ): Promise<boolean> {
    const res = await this.evaluateTestAccess(test, user, providedCode, options);
    return res.allowed;
  }

  checkTestAccess(
    test: any,
    user: any,
    providedCode?: string,
    options?: { ip?: string; preview?: boolean; mode?: 'test' | 'train' | 'perfect' }
  ): boolean {
    if (!test) return false;
    const isLive = test.is_published !== false && test.isLive !== false && test.isPublished !== false;
    const isAdmin = user?.userRole === 'admin';
    const isCreator = Boolean(
      (user?.userId && test.createdBy && String(test.createdBy) === String(user.userId)) ||
      (user?.userEmail && test.creatorEmail && String(test.creatorEmail).toLowerCase() === String(user.userEmail).toLowerCase())
    );

    // 1. Live / Preview
    if (!isLive) {
      if (isAdmin || isCreator) return true;
      return false;
    }

    // 2. Admin & Creator
    if (isAdmin || isCreator) return true;

    // 3. Allowed users
    if (Array.isArray(test.allowedUsers) && test.allowedUsers.length > 0) {
      if (user?.userId && test.allowedUsers.some((u: any) => String(u) === String(user.userId))) return true;
      if (user?.userEmail && test.allowedUsers.some((u: any) => String(u).toLowerCase() === String(user.userEmail).toLowerCase())) return true;
      if (user?.username) {
        const clean = String(user.username).toLowerCase().replace(/^@/, '');
        if (test.allowedUsers.some((u: any) => String(u).toLowerCase().replace(/^@/, '') === clean)) return true;
      }
    }

    // 4. Allowed groups (sync check)
    const testGroupIds = [
      ...(Array.isArray(test.allowedGroupIds) ? test.allowedGroupIds : []),
      ...(Array.isArray(test.allowedGroups) ? test.allowedGroups : []),
      ...(Array.isArray(test.groups) ? test.groups : [])
    ].map(g => String(g).trim()).filter(Boolean);

    if (testGroupIds.length > 0) {
      const userGroupCandidates: string[] = [
        ...(Array.isArray(user?.groups) ? user.groups : []),
        ...(Array.isArray(user?.groupIds) ? user.groupIds : []),
        user?.group || '',
        user?.gradeLevel || '',
        user?.schoolName || ''
      ].filter(Boolean).map(g => String(g).trim().toLowerCase());

      if (testGroupIds.some((tg: any) => userGroupCandidates.includes(String(tg).trim().toLowerCase()))) {
        return true;
      }
    }

    // 5. Passcode (sync check with rate limit)
    if (providedCode) {
      const clientIp = options?.ip || '127.0.0.1';
      const testKey = String(test.id || test._id || 'test');
      const rateLimitUserId =
        !user?.isGuest && !String(user?.userId || '').startsWith('guest_')
          ? (user?.userId || user?.userEmail || user?.username || null)
          : null;
      const rl = checkPasscodeRateLimit(clientIp, testKey, rateLimitUserId);
      if (!rl.allowed) return false;

      const clean = String(providedCode).trim().toLowerCase();
      if (test.accessCode && String(test.accessCode).trim().toLowerCase() === clean) {
        recordPasscodeAttempt(clientIp, testKey, true, rateLimitUserId);
        return true;
      }
      if (test.access_code && String(test.access_code).trim().toLowerCase() === clean) {
        recordPasscodeAttempt(clientIp, testKey, true, rateLimitUserId);
        return true;
      }
      if (test.code && String(test.code).trim().toLowerCase() === clean) {
        recordPasscodeAttempt(clientIp, testKey, true, rateLimitUserId);
        return true;
      }
      if (Array.isArray(test.accessCodes) && test.accessCodes.length > 0) {
        const m = test.accessCodes.find((ac: any) => {
          const val = typeof ac === 'string' ? ac : ac?.code;
          return val && String(val).trim().toLowerCase() === clean;
        });
        if (m) {
          if (typeof m === 'string' || !m.expiresAt || new Date(m.expiresAt).getTime() > Date.now()) {
            recordPasscodeAttempt(clientIp, testKey, true, rateLimitUserId);
            return true;
          }
        }
      }
      recordPasscodeAttempt(clientIp, testKey, false, rateLimitUserId);
      return false;
    }

    // 6. Public (Ignored if allowedUsers or allowedGroupIds is non-empty)
    const hasUserOrGroupRestrictions =
      (Array.isArray(test.allowedUsers) && test.allowedUsers.length > 0) ||
      testGroupIds.length > 0;

    if (hasUserOrGroupRestrictions) {
      return false;
    }

    const isPublic = test.visibility === 'public' || test.accessControl === 'public' || test.isPublic === true;
    const isBuiltInOrUnrestricted =
      !test.visibility &&
      !test.accessControl &&
      (!test.accessCodes || test.accessCodes.length === 0) &&
      !test.accessCode;

    return isPublic || isBuiltInOrUnrestricted;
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

    // 1. Tìm đề thi (theo _id hoặc id slug)
    let testDoc: any = null;
    if (/^[0-9a-fA-F]{24}$/.test(testId)) {
      try {
        testDoc = await db.collection('tests').findOne({ _id: new ObjectId(testId) });
      } catch (e) {}
    }
    if (!testDoc) {
      testDoc = await db.collection('tests').findOne({ id: testId });
    }
    if (!testDoc) return false;

    // 2. Lấy câu hỏi nguồn từ ngân hàng câu hỏi để xác thực chúng tồn tại
    const objectIds = questionIds
      .filter(qid => typeof qid === 'string' && /^[0-9a-fA-F]{24}$/.test(qid))
      .map(qid => new ObjectId(qid));

    const sourceQuestions = await db.collection('questions').find({
      $or: [
        { id: { $in: questionIds } },
        { _id: { $in: objectIds } }
      ]
    }).project({ id: 1, _id: 1 }).toArray();

    if (sourceQuestions.length === 0) return false;

    // 3. Lọc ra danh sách ID hợp lệ để gắn (Ưu tiên dùng field `id` string định danh)
    const validQuestionIdsToAdd = sourceQuestions.map(q => q.id || q._id.toString());

    // 4. Reference: Cập nhật trực tiếp mảng questionIds của đề thi
    await db.collection('tests').updateOne(
      { _id: testDoc._id },
      {
        $addToSet: { questionIds: { $each: validQuestionIdsToAdd } },
        $set: { updatedAt: new Date() }
      }
    );

    return true;
  }

  /**
   * Check if an access code is already in use by another test
   * @param rawCode The access code to check
   * @param excludeTestId Optional test ID or _id to exclude (for edit scenarios)
   */
  async findConflictingTestByAccessCode(rawCode: string, excludeTestId?: string): Promise<any | null> {
    if (!rawCode || typeof rawCode !== 'string' || !rawCode.trim()) {
      return null;
    }
    const code = rawCode.trim();
    const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const { db } = await connectToDatabase();

    const codeRegex = new RegExp(`^${escaped}$`, 'i');

    const codeConditions: any = {
      $or: [
        { 'accessCodes.code': { $regex: codeRegex } },
        { accessCodes: { $regex: codeRegex } },
        { accessCode: { $regex: codeRegex } },
        { passcode: { $regex: codeRegex } },
        { access_code: { $regex: codeRegex } },
        { 'access_codes.code': { $regex: codeRegex } },
        { access_codes: { $regex: codeRegex } }
      ]
    };

    if (excludeTestId && typeof excludeTestId === 'string' && excludeTestId.trim()) {
      const cleanExcludeId = excludeTestId.trim();
      const excludeConditions: any[] = [{ id: { $ne: cleanExcludeId } }];
      if (ObjectId.isValid(cleanExcludeId) && cleanExcludeId.length === 24) {
        excludeConditions.push({ _id: { $ne: new ObjectId(cleanExcludeId) } });
      } else {
        excludeConditions.push({ _id: { $ne: cleanExcludeId } });
      }

      return await db.collection('tests').findOne({
        $and: [
          codeConditions,
          ...excludeConditions
        ]
      });
    }

    return await db.collection('tests').findOne(codeConditions);
  }

  /**
   * Find and validate a test by its access code
   */
  /**
   * Generate a unique uppercase access code guaranteed not to exist in the database
   */
  async generateUniqueAccessCode(prefix: string = ""): Promise<string> {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const targetLength = Math.max(prefix.length + 4, 6);
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = prefix.toUpperCase();
      while (code.length < targetLength) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      const conflict = await this.findConflictingTestByAccessCode(code);
      if (!conflict) {
        return code;
      }
    }
    return (prefix ? prefix.toUpperCase() : "TEST") + Math.floor(1000 + Math.random() * 9000);
  }

  async findTestByAccessCode(rawCode: string): Promise<{
    test: any;
    matchedCode: { code: string; name?: string; expiresAt?: Date | null; isExpired?: boolean };
  } | null> {
    if (!rawCode || typeof rawCode !== 'string' || !rawCode.trim()) {
      return null;
    }
    const code = rawCode.trim();
    const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const { db } = await connectToDatabase();

    const testDocs = await db.collection('tests').find({
      $or: [
        { 'accessCodes.code': { $regex: new RegExp(`^${escaped}$`, 'i') } },
        { accessCodes: { $regex: new RegExp(`^${escaped}$`, 'i') } },
        { accessCode: { $regex: new RegExp(`^${escaped}$`, 'i') } },
        { access_code: { $regex: new RegExp(`^${escaped}$`, 'i') } },
        { 'access_codes.code': { $regex: new RegExp(`^${escaped}$`, 'i') } },
        { access_codes: { $regex: new RegExp(`^${escaped}$`, 'i') } },
        { code: { $regex: new RegExp(`^${escaped}$`, 'i') } },
        { id: { $regex: new RegExp(`^${escaped}$`, 'i') } },
        { tags: { $regex: new RegExp(`^${escaped}$`, 'i') } }
      ]
    }).sort({ is_published: -1, updatedAt: -1, createdAt: -1 }).toArray();

    const testDoc = testDocs[0];

    if (!testDoc) return null;

    let matchedCode: any = null;

    if (Array.isArray(testDoc.accessCodes)) {
      matchedCode = testDoc.accessCodes.find(
        (c: any) => {
          const val = typeof c === 'string' ? c : c?.code;
          return val && String(val).trim().toLowerCase() === code.toLowerCase();
        }
      );
      if (typeof matchedCode === 'string') {
        matchedCode = { code: matchedCode, name: testDoc.title || 'Mã truy cập' };
      }
    }

    if (!matchedCode && Array.isArray(testDoc.access_codes)) {
      matchedCode = testDoc.access_codes.find(
        (c: any) => {
          const val = typeof c === 'string' ? c : c?.code;
          return val && String(val).trim().toLowerCase() === code.toLowerCase();
        }
      );
      if (typeof matchedCode === 'string') {
        matchedCode = { code: matchedCode, name: testDoc.title || 'Mã truy cập' };
      }
    }

    if (!matchedCode && testDoc.accessCode && String(testDoc.accessCode).trim().toLowerCase() === code.toLowerCase()) {
      matchedCode = { code: testDoc.accessCode, name: testDoc.title || 'Mã truy cập' };
    }

    if (!matchedCode && testDoc.access_code && String(testDoc.access_code).trim().toLowerCase() === code.toLowerCase()) {
      matchedCode = { code: testDoc.access_code, name: testDoc.title || 'Mã truy cập' };
    }

    if (!matchedCode && testDoc.code && String(testDoc.code).trim().toLowerCase() === code.toLowerCase()) {
      matchedCode = { code: testDoc.code, name: testDoc.title || 'Mã truy cập' };
    }

    // Fallback if matched by id or tags
    if (!matchedCode) {
      matchedCode = { code: code, name: testDoc.title || 'Mã truy cập' };
    }

    let isExpired = false;
    let expiresAt: Date | null = null;
    if (matchedCode.expiresAt) {
      const parsed = new Date(matchedCode.expiresAt);
      if (!isNaN(parsed.getTime())) {
        expiresAt = parsed;
        if (parsed.getTime() <= Date.now()) {
          isExpired = true;
        }
      }
    }

    const testId = testDoc.id || testDoc._id.toString();
    const fullTest = await this.getTestById(testId);

    return {
      test: fullTest || testDoc,
      matchedCode: {
        code: matchedCode.code || code,
        name: matchedCode.name || testDoc.title || 'Mã truy cập',
        expiresAt,
        isExpired
      }
    };
  }
}

export const testRepo = new MongoTestRepository();
