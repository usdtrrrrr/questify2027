import { Question } from '../types';
import { MongoQuestionRepository } from './mongo-repository';

export interface LevelSummary {
  id: string;
  name: string;
  questionCount: number;
  stats: { name: string; count: number }[];
  category?: string;
  tags?: string[];
  difficulty?: string;
  duration?: string;
  passingThreshold?: number;
  allowedModes?: string[];
  allowedUsers?: string[];
  allowedGroups?: string[];
  allowedGroupIds?: string[];
  accessControl?: 'public' | 'restricted' | string;
  isPublic?: boolean;
  accessCode?: string;
  visibility?: 'public' | 'private' | 'code';
  accessCodes?: Array<{
    code: string;
    name: string;
    expiresAt?: Date | string | null;
    createdAt?: Date | string | null;
  }>;
  isPublished?: boolean;
  createdBy?: string;
  creatorEmail?: string;
  testCategory?: string;
  categoryId?: string;
  createdAt?: string | Date;
  attemptStatus?: 'not_started' | 'completed';
  highestScore?: number | null;
  requiresCode?: boolean;
  levelLabel?: string;
}

export type UserStatus = 'active' | 'suspended' | 'inactive';

export interface UserSummary {
  _id: string;
  email: string;
  username?: string;
  role: string;
  status?: UserStatus;
  displayName?: string;
  avatarInitials?: string;
  gradeLevel?: string;
  schoolName?: string;
  subjectSpecialty?: string;
  bio?: string;
  preferredLanguage?: 'en' | 'vi';
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface UserListResult {
  users: UserSummary[];
  total: number;
  pages: number;
}

export interface TestSummary {
  _id: string;
  id: string;
  title: string;
  name?: string;
  description?: string;
  category?: string;
  tags?: string[];
  difficulty?: string;
  duration?: string;
  passing_threshold?: number;
  is_published?: boolean;
  isLive?: boolean;
  visibility?: 'public' | 'private' | 'code';
  accessControl?: 'public' | 'restricted' | string;
  isPublic?: boolean;
  accessCode?: string;
  accessCodes?: Array<{
    code: string;
    name: string;
    expiresAt?: Date | string | null;
    createdAt?: Date | string | null;
  }>;
  allowedUsers?: string[];
  allowedGroups?: string[];
  allowedGroupIds?: string[];
  allowedModes?: string[];
  questionCount?: number;
  submissionCount?: number;
  createdBy?: string;
  creatorEmail?: string;
  testCategory?: string;
  createdAt?: string | Date;
}

export interface AdminQuestionSummary {
  _id: string;
  id?: string;
  text: string;
  question_text: string;
  type: string;
  question_type: string;
  category: string;
  testId: string;
  levelId?: string;
  points: number;
}

export interface AdminQuestionListResult {
  questions: AdminQuestionSummary[];
  total: number;
  pages: number;
  availableTests: string[];
  availableLevels?: string[];
  availableTypes: string[];
}

export interface AdminStats {
  totalUsers: number;
  totalTests: number;
  totalQuestions: number;
  totalSubmissions: number;
  roleCounts: Record<string, number>;
}

export interface EducatorStats {
  totalTestsCreated: number;
  totalAttempts: number;
  distinctStudents: number;
  averageScore: number;
  mostAttemptedAssessment: {
    testId: string;
    title: string;
    attemptCount: number;
  } | null;
}

export interface TestSubmissionSummary {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userUsername?: string;
  score: number;
  maxScore: number;
  percentage: number;
  isPassed: boolean;
  mode: string;
  submittedAt: string | Date;
}

export interface TestDetailedStats {
  totalAttempts: number;
  distinctStudents: number;
  passCount: number;
  failCount: number;
  passRate: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  medianScore: number;
  modes: {
    test: number;
    train: number;
  };
  scoreDistribution: {
    label: string;
    range: string;
    count: number;
    percentage: number;
    color: string;
  }[];
  recentSubmissions: TestSubmissionSummary[];
}

export interface UserStats {
  totalAttempts: number;
  passedCount: number;
  passRate: number;
  averageScore: number;
  highestScore: number;
}

export interface QuestionRepository {
  // Existing methods
  getQuestions(): Promise<Question[]>;
  getQuestionsByLevel(levelId: string): Promise<Question[]>;
  getQuestionsForTest(levelId: string): Promise<any[]>;
  getQuestionsByCategory(category: string): Promise<Question[]>;
  listLevels(): Promise<LevelSummary[]>;
  getResultsByUser(userId: string, email?: string): Promise<any[]>;
  getResultById(id: string): Promise<any | null>;

  // User management
  getUserById(id: string): Promise<UserSummary | null>;
  getUserByEmail(email: string): Promise<UserSummary | null>;
  getUserByUsername(username: string): Promise<UserSummary | null>;
  getUsersByIds(ids: string[]): Promise<UserSummary[]>;
  listUsers(filter?: { search?: string; role?: string; status?: string }, page?: number, limit?: number): Promise<UserListResult>;
  updateUserRole(id: string, role: string): Promise<boolean>;
  updateUserStatus(id: string, status: string): Promise<boolean>;
  deleteUser(id: string): Promise<boolean>;

  // Test management
  listTests(filter?: { createdBy?: string }): Promise<TestSummary[]>;
  getTestById(id: string): Promise<TestSummary | null>;
  createTest(data: Partial<TestSummary> & Record<string, any>): Promise<TestSummary>;
  updateTest(id: string, data: Partial<TestSummary> & Record<string, any>): Promise<boolean>;
  deleteTest(id: string): Promise<boolean>;
  attachQuestionsToTest(testId: string, questionIds: string[]): Promise<boolean>;
  findTestByAccessCode(rawCode: string): Promise<{
    test: any;
    matchedCode: { code: string; name?: string; expiresAt?: Date | null; isExpired?: boolean };
  } | null>;
  findConflictingTestByAccessCode(rawCode: string, excludeTestId?: string): Promise<any | null>;
  generateUniqueAccessCode(prefix?: string): Promise<string>;

  // Admin Question Bank
  listQuestionsAdmin(
    filter?: { search?: string; testId?: string; levelId?: string; type?: string; explanationStatus?: string },
    page?: number,
    limit?: number
  ): Promise<AdminQuestionListResult>;
  getQuestionById(id: string): Promise<any | null>;
  updateQuestionById(id: string, data: Record<string, any>): Promise<boolean>;
  deleteQuestionById(id: string): Promise<boolean>;
  createQuestionForTest(testId: string, data: Record<string, any>): Promise<any>;
  bulkCreateQuestionsForTest(testId: string, questions: Record<string, any>[], userId?: string): Promise<{ count: number; insertedIds: string[] }>;
  listQuestionBankForImport(filter: { createdBy?: string; tags?: string[]; search?: string }): Promise<any[]>;

  // Stats
  getStats(): Promise<AdminStats>;
  getEducatorStats(userId: string, email?: string): Promise<EducatorStats>;

  // Site Settings & Maintenance
  getSiteSettings(): Promise<SiteSettings>;
  updateSiteSettings(updates: Partial<SiteSettings>, updatedBy?: string): Promise<SiteSettings>;
}

import { MongoUserRepository, userRepo } from './user-repository';
import { MongoTestRepository, testRepo } from './test-repository';
import { MongoQuestionBankRepository, questionBankRepo } from './question-bank-repository';
import { MongoStatsRepository, statsRepo } from './stats-repository';
import { MongoResultsRepository, resultsRepo } from './results-repository';
import { MongoSettingsRepository, settingsRepo, type SiteSettings } from './settings-repository';
import { MongoGroupRepository, groupRepo, type GroupRecord, type CreateGroupInput } from './group-repository';

import { MongoCategoryRepository, categoryRepo, type CategoryDoc } from './category-repository';

// Export the implementation to be used by the app.
export const repository: QuestionRepository = new MongoQuestionRepository();
export {
  userRepo,
  testRepo,
  categoryRepo,
  questionBankRepo,
  statsRepo,
  resultsRepo,
  settingsRepo,
  groupRepo,
  MongoUserRepository,
  MongoTestRepository,
  MongoCategoryRepository,
  MongoQuestionBankRepository,
  MongoStatsRepository,
  MongoResultsRepository,
  MongoSettingsRepository,
  MongoGroupRepository
};
export type { CategoryDoc };
export type { SiteSettings, GroupRecord, CreateGroupInput };
export type {
  AttemptRecord,
  AdminResultSummary,
  AdminResultsFilter,
  AdminResultsStats,
  AdminResultsListResponse
} from './results-repository';
export { isAttemptOverdue } from './results-repository';

