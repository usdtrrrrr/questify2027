import { MongoClient, Db } from 'mongodb';
import { Question } from '../types';
import { QuestionRepository, LevelSummary } from './index';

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
  async getQuestions(): Promise<Question[]> {
    // Mimicking JsonQuestionRepository behavior of returning level1_gm_1 by default
    return this.getQuestionsByLevel('level1_gm_1');
  }

  async getQuestionsByLevel(levelId: string): Promise<Question[]> {
    const { db } = await connectToDatabase();
    const questions = await db.collection('questions')
      .find({ levelId })
      .toArray();
      
    // Strip MongoDB _id and internal levelId to match expected interface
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

    // Pipeline to group by levelId, count total, and count by category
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
        stats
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

  async getResultsByUser(userId: string): Promise<any[]> {
    const { db } = await connectToDatabase();
    const results = await db.collection('results')
      .find({ userId })
      .sort({ submittedAt: -1 })
      .toArray();
    return results;
  }
}
