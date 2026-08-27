import { connectToDatabase } from './db';
import { AdminStats } from './index';

export class MongoStatsRepository {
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
