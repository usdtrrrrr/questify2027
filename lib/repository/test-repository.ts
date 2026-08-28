import { ObjectId } from 'mongodb';
import { connectToDatabase } from './db';
import { TestSummary, LevelSummary } from './index';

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
        createdBy: testDoc?.createdBy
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
      allowedModes: (Array.isArray(test.allowedModes) && test.allowedModes.length > 0) ? test.allowedModes : ['test', 'train'],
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
}
