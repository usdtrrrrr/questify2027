// lib/repository/stats-repository.ts — Aggregated metrics, educator stats, and admin dashboard statistics
import { AdminStats, EducatorStats, TestDetailedStats } from './index';
import { AdminDashboardData, queryAdminStats, queryAdminDashboardData } from './stats/admin-stats';
import { queryEducatorStats } from './stats/educator-stats';
import { querySingleTestStats } from './stats/test-item-stats';

export type { AdminDashboardData };

export class MongoStatsRepository {
  async getStats(): Promise<AdminStats> {
    return queryAdminStats();
  }

  async getAdminDashboardData(): Promise<AdminDashboardData> {
    return queryAdminDashboardData();
  }

  async getEducatorStats(userId: string, email?: string): Promise<EducatorStats> {
    return queryEducatorStats(userId, email);
  }

  async getSingleTestStats(levelIdentifiers: string | string[], passingThreshold: number = 70): Promise<TestDetailedStats> {
    return querySingleTestStats(levelIdentifiers, passingThreshold);
  }
}

export const statsRepo = new MongoStatsRepository();
