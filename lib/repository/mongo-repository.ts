import { Question } from '../types';
import {
  QuestionRepository,
  LevelSummary,
  UserSummary,
  UserListResult,
  TestSummary,
  AdminQuestionListResult,
  AdminStats,
  EducatorStats,
  UserStats
} from './index';
import { MongoUserRepository, userRepo } from './user-repository';
import { MongoTestRepository, testRepo } from './test-repository';
import { MongoQuestionBankRepository, questionBankRepo } from './question-bank-repository';
import { MongoStatsRepository, statsRepo } from './stats-repository';
import { MongoResultsRepository, resultsRepo } from './results-repository';
import { MongoSettingsRepository, settingsRepo, SiteSettings } from './settings-repository';

export { MongoUserRepository, userRepo } from './user-repository';
export { MongoTestRepository, testRepo } from './test-repository';
export { MongoQuestionBankRepository, questionBankRepo } from './question-bank-repository';
export { MongoStatsRepository, statsRepo } from './stats-repository';
export { MongoResultsRepository, resultsRepo } from './results-repository';
export { MongoSettingsRepository, settingsRepo } from './settings-repository';
export { connectToDatabase } from './db';

/**
 * Unified MongoQuestionRepository coordinator combining domain sub-repositories
 */
export class MongoQuestionRepository implements QuestionRepository {
  private userRepo = new MongoUserRepository();
  private testRepo = new MongoTestRepository();
  private questionRepo = new MongoQuestionBankRepository();
  private resultsRepo = new MongoResultsRepository();
  private statsRepo = new MongoStatsRepository();
  private settingsRepo = new MongoSettingsRepository();

  // Questions
  getQuestions(): Promise<Question[]> {
    return this.questionRepo.getQuestions();
  }

  getQuestionsByLevel(levelId: string): Promise<Question[]> {
    return this.questionRepo.getQuestionsByLevel(levelId);
  }

  getQuestionsForTest(levelId: string): Promise<any[]> {
    return this.questionRepo.getQuestionsForTest(levelId);
  }

  getQuestionsByCategory(category: string): Promise<Question[]> {
    return this.questionRepo.getQuestionsByCategory(category);
  }

  getResultsByUser(userId: string, email?: string): Promise<any[]> {
    return this.resultsRepo.getResultsByUser(userId, email);
  }

  getResultById(id: string): Promise<any | null> {
    return this.resultsRepo.getResultById(id);
  }

  listQuestionsAdmin(
    filter?: { search?: string; levelId?: string; type?: string },
    page = 1,
    limit = 10
  ): Promise<AdminQuestionListResult> {
    return this.questionRepo.listQuestionsAdmin(filter, page, limit);
  }

  getQuestionById(id: string): Promise<any | null> {
    return this.questionRepo.getQuestionById(id);
  }

  updateQuestionById(id: string, data: Record<string, any>): Promise<boolean> {
    return this.questionRepo.updateQuestionById(id, data);
  }

  deleteQuestionById(id: string): Promise<boolean> {
    return this.questionRepo.deleteQuestionById(id);
  }

  createQuestionForTest(testId: string, data: Record<string, any>): Promise<any> {
    return this.questionRepo.createQuestionForTest(testId, data);
  }

  bulkCreateQuestionsForTest(testId: string, questions: Record<string, any>[], userId?: string): Promise<{ count: number; insertedIds: string[] }> {
    return this.questionRepo.bulkCreateQuestionsForTest(testId, questions, userId);
  }

  listQuestionBankForImport(filter: { createdBy?: string; tags?: string[]; search?: string }): Promise<any[]> {
    return this.questionRepo.listQuestionBankForImport(filter);
  }

  // Levels & Tests
  listLevels(): Promise<LevelSummary[]> {
    return this.testRepo.listLevels();
  }

  listTests(filter?: { createdBy?: string }): Promise<TestSummary[]> {
    return this.testRepo.listTests(filter);
  }

  getTestById(id: string): Promise<TestSummary | null> {
    return this.testRepo.getTestById(id);
  }

  createTest(data: Partial<TestSummary> & Record<string, any>): Promise<TestSummary> {
    return this.testRepo.createTest(data);
  }

  updateTest(id: string, data: Partial<TestSummary> & Record<string, any>): Promise<boolean> {
    return this.testRepo.updateTest(id, data);
  }

  deleteTest(id: string): Promise<boolean> {
    return this.testRepo.deleteTest(id);
  }

  attachQuestionsToTest(testId: string, questionIds: string[]): Promise<boolean> {
    return this.testRepo.attachQuestionsToTest(testId, questionIds);
  }

  findTestByAccessCode(rawCode: string): Promise<{
    test: any;
    matchedCode: { code: string; name?: string; expiresAt?: Date | null; isExpired?: boolean };
  } | null> {
    return this.testRepo.findTestByAccessCode(rawCode);
  }

  findConflictingTestByAccessCode(rawCode: string, excludeTestId?: string): Promise<any | null> {
    return this.testRepo.findConflictingTestByAccessCode(rawCode, excludeTestId);
  }

  generateUniqueAccessCode(prefix?: string): Promise<string> {
    return this.testRepo.generateUniqueAccessCode(prefix);
  }

  // Users
  getUserById(id: string): Promise<UserSummary | null> {
    return this.userRepo.getUserById(id);
  }

  getUserByEmail(email: string): Promise<UserSummary | null> {
    return this.userRepo.getUserByEmail(email);
  }

  getUserByUsername(username: string): Promise<UserSummary | null> {
    return this.userRepo.getUserByUsername(username);
  }

  getUsersByIds(ids: string[]): Promise<UserSummary[]> {
    return this.userRepo.getUsersByIds(ids);
  }

  listUsers(filter?: { search?: string; role?: string; status?: string }, page = 1, limit = 10): Promise<UserListResult> {
    return this.userRepo.listUsers(filter, page, limit);
  }

  updateUserRole(id: string, role: string): Promise<boolean> {
    return this.userRepo.updateUserRole(id, role);
  }

  updateUserStatus(id: string, status: string): Promise<boolean> {
    return this.userRepo.updateUserStatus(id, status);
  }

  deleteUser(id: string): Promise<boolean> {
    return this.userRepo.deleteUser(id);
  }

  // Stats
  getStats(): Promise<AdminStats> {
    return this.statsRepo.getStats();
  }

  getEducatorStats(userId: string, email?: string): Promise<EducatorStats> {
    return this.statsRepo.getEducatorStats(userId, email);
  }

  // Site Settings
  getSiteSettings(): Promise<SiteSettings> {
    return this.settingsRepo.getSettings();
  }

  updateSiteSettings(updates: Partial<SiteSettings>, updatedBy?: string): Promise<SiteSettings> {
    return this.settingsRepo.updateSettings(updates, updatedBy);
  }
}
