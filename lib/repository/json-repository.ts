import fs from 'fs';
import path from 'path';
import { Question } from '../types';
import {
  QuestionRepository,
  LevelSummary,
  UserSummary,
  UserListResult,
  TestSummary,
  AdminQuestionSummary,
  AdminQuestionListResult,
  AdminStats,
  EducatorStats,
  UserStats,
  SiteSettings
} from './index';

export class JsonQuestionRepository implements QuestionRepository {
  private getLevelFilePath(levelId: string): string {
    return path.join(process.cwd(), 'data', `${levelId}.json`);
  }

  private getAllQuestionsFromFiles(): { question: Question; levelId: string }[] {
    const dataDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      return [];
    }

    const files = fs.readdirSync(dataDir);
    const jsonFiles = files.filter(f => f.match(/^level\d+_gm_\d+\.json$/));
    const all: { question: Question; levelId: string }[] = [];

    for (const filename of jsonFiles) {
      const levelId = path.basename(filename, '.json');
      const content = fs.readFileSync(path.join(dataDir, filename), 'utf-8');
      try {
        const questions = JSON.parse(content) as Question[];
        for (const q of questions) {
          all.push({ question: q, levelId });
        }
      } catch (e) {}
    }

    return all;
  }

  async getQuestions(): Promise<Question[]> {
    return this.getQuestionsByLevel('level1_gm_1');
  }

  async getQuestionsByLevel(levelId: string): Promise<Question[]> {
    const filePath = this.getLevelFilePath(levelId);
    if (!fs.existsSync(filePath)) {
      return [];
    }
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content) as Question[];
  }

  async getQuestionsByCategory(category: string): Promise<Question[]> {
    const all = await this.getQuestions();
    return all.filter((q) => q.category === category);
  }

  async listLevels(): Promise<LevelSummary[]> {
    const dataDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      return [];
    }
    
    const files = fs.readdirSync(dataDir);
    const jsonFiles = files.filter(f => f.match(/^level\d+_gm_\d+\.json$/));
    
    const summaries: LevelSummary[] = [];
    
    const categories = [
      "Technology Basics",
      "Safety and Security",
      "Digital Citizenship",
      "Information Management",
      "Content Creation",
      "Communication",
      "Collaboration"
    ];
    
    for (const filename of jsonFiles) {
      const levelId = path.basename(filename, '.json');
      const content = fs.readFileSync(path.join(dataDir, filename), 'utf-8');
      const questions = JSON.parse(content) as Question[];
      
      const match = levelId.match(/level(\d+)_gm_(\d+)/);
      let name = levelId;
      if (match) {
        name = `Level ${match[1]}: GM ${match[2]}`;
      }
      
      const stats = categories.map(cat => ({
        name: cat,
        count: questions.filter(q => q.category === cat).length
      })).filter(s => s.count > 0);
      
      summaries.push({
        id: levelId,
        name,
        questionCount: questions.length,
        stats,
        allowedModes: ['test']
      });
    }
    
    return summaries.sort((a, b) => a.name.localeCompare(b.name));
  }

  async getResultsByUser(userId: string, email?: string): Promise<any[]> {
    return [];
  }

  async getResultById(id: string): Promise<any | null> {
    return null;
  }

  // --- User management methods ---

  async getUserById(id: string): Promise<UserSummary | null> {
    return {
      _id: id,
      email: 'mock.user@example.com',
      role: 'admin',
      createdAt: new Date()
    };
  }

  async getUserByEmail(email: string): Promise<UserSummary | null> {
    const cleanEmail = email.trim().toLowerCase();
    return {
      _id: `user_${cleanEmail.replace(/[^a-z0-9]/g, '_')}`,
      email: cleanEmail,
      role: cleanEmail.includes('admin') ? 'admin' : 'user',
      createdAt: new Date()
    };
  }

  async getUserByUsername(username: string): Promise<UserSummary | null> {
    const cleanUsername = username.trim().toLowerCase();
    return {
      _id: `user_${cleanUsername.replace(/[^a-z0-9]/g, '_')}`,
      email: `${cleanUsername}@example.com`,
      username: cleanUsername,
      role: cleanUsername.includes('admin') ? 'admin' : 'user',
      createdAt: new Date()
    };
  }

  async getUsersByIds(ids: string[]): Promise<UserSummary[]> {
    return ids.map(id => ({
      _id: id,
      email: `${id}@example.com`,
      role: 'user',
      createdAt: new Date()
    }));
  }

  async listUsers(filter?: { search?: string; role?: string; status?: string }, page = 1, limit = 10): Promise<UserListResult> {
    const mockUsers: UserSummary[] = [
      {
        _id: 'mock_admin_1',
        email: 'admin@example.com',
        role: 'admin',
        status: 'active',
        createdAt: new Date()
      },
      {
        _id: 'mock_educator_1',
        email: 'educator@example.com',
        role: 'educator',
        status: 'active',
        createdAt: new Date()
      },
      {
        _id: 'mock_user_1',
        email: 'student@example.com',
        role: 'user',
        status: 'active',
        createdAt: new Date()
      }
    ];

    const search = filter?.search?.toLowerCase() || '';
    const roleFilter = filter?.role || '';
    const statusFilter = filter?.status || '';
    let filtered = mockUsers;

    if (search) {
      filtered = filtered.filter(u => u.email.toLowerCase().includes(search));
    }
    if (roleFilter && ['user', 'educator', 'admin'].includes(roleFilter)) {
      filtered = filtered.filter(u => u.role === roleFilter);
    }
    if (statusFilter && ['active', 'suspended', 'inactive'].includes(statusFilter)) {
      filtered = filtered.filter(u => (u.status || 'active') === statusFilter);
    }

    const skip = (page - 1) * limit;
    const paginated = filtered.slice(skip, skip + limit);

    return {
      users: paginated,
      total: filtered.length,
      pages: Math.ceil(filtered.length / limit) || 1
    };
  }

  async updateUserRole(id: string, role: string): Promise<boolean> {
    return true;
  }

  async updateUserStatus(id: string, status: string): Promise<boolean> {
    return true;
  }

  async deleteUser(id: string): Promise<boolean> {
    return true;
  }

  // --- Test management methods ---

  async listTests(filter?: { createdBy?: string }): Promise<TestSummary[]> {
    const levels = await this.listLevels();
    return levels.map(l => ({
      _id: l.id,
      id: l.id,
      title: l.name,
      description: `Test for ${l.name}`,
      category: 'General',
      difficulty: l.difficulty || 'Medium',
      duration: l.duration || '40m',
      passing_threshold: l.passingThreshold ?? 75,
      is_published: true,
      allowedModes: ['test'],
      questionCount: l.questionCount,
      createdBy: filter?.createdBy || 'System',
      creatorEmail: 'System',
      createdAt: new Date()
    }));
  }

  async getTestById(id: string): Promise<TestSummary | null> {
    const levels = await this.listLevels();
    const found = levels.find(l => l.id === id);
    if (!found) return null;

    return {
      _id: found.id,
      id: found.id,
      title: found.name,
      description: `Test for ${found.name}`,
      category: 'General',
      difficulty: found.difficulty || 'Medium',
      duration: found.duration || '40m',
      passing_threshold: found.passingThreshold ?? 75,
      is_published: true,
      allowedModes: ['test'],
      questionCount: found.questionCount,
      createdBy: 'System',
      creatorEmail: 'System',
      createdAt: new Date()
    };
  }

  async createTest(data: Partial<TestSummary> & Record<string, any>): Promise<TestSummary> {
    const testId = data.id || `custom_${Date.now()}`;
    const allowedModes = Array.isArray(data.allowedModes) && data.allowedModes.length > 0
      ? data.allowedModes.filter((m: any) => m === 'train' || m === 'test')
      : ['test'];
    return {
      _id: `test_${Date.now()}`,
      id: testId,
      title: data.title || 'New Test',
      description: data.description || '',
      category: data.category || 'General',
      difficulty: data.difficulty || 'Medium',
      duration: data.duration || '40m',
      passing_threshold: data.passing_threshold ?? 75,
      is_published: !!data.is_published,
      allowedModes: allowedModes.length > 0 ? allowedModes : ['test'],
      questionCount: 0,
      createdBy: data.createdBy || 'System',
      createdAt: new Date()
    };
  }

  async updateTest(id: string, data: Partial<TestSummary> & Record<string, any>): Promise<boolean> {
    return true;
  }

  async deleteTest(id: string): Promise<boolean> {
    return true;
  }

  // --- Admin Question Bank methods ---

  async listQuestionsAdmin(
    filter?: { search?: string; levelId?: string; type?: string },
    page = 1,
    limit = 10
  ): Promise<AdminQuestionListResult> {
    const allItems = this.getAllQuestionsFromFiles();
    const search = (filter?.search || '').toLowerCase();
    const levelId = filter?.levelId || '';
    const type = filter?.type || '';

    let filtered = allItems.map(({ question: q, levelId: qLevelId }) => {
      const qAny = q as any;
      return {
        _id: q.id || `id_${Math.random()}`,
        id: q.id,
        text: q.question_text || qAny.text || 'Untitled Question',
        question_text: q.question_text || qAny.text || 'Untitled Question',
        type: q.question_type || qAny.type || 'Unknown',
        question_type: q.question_type || qAny.type || 'Unknown',
        category: q.category || 'Uncategorized',
        levelId: qLevelId,
        points: q.points || 1
      } as AdminQuestionSummary;
    });

    if (search) {
      filtered = filtered.filter(q =>
        q.question_text.toLowerCase().includes(search) || q.text.toLowerCase().includes(search)
      );
    }
    if (levelId) {
      filtered = filtered.filter(q => q.levelId === levelId);
    }
    if (type) {
      filtered = filtered.filter(q => q.type === type || q.question_type === type);
    }

    const availableLevels = [...new Set(allItems.map(i => i.levelId))].filter(Boolean);
    const rawTypes = [...new Set(filtered.map(q => q.type))].filter(Boolean);
    const standardTypes = ['single_choice', 'multiple_choice', 'multiple_true_false', 'matching', 'matrix_choice', 'ordering', 'hotspot'];
    const availableTypes = [...new Set([...rawTypes, ...standardTypes])];

    const skip = (page - 1) * limit;
    const paginated = filtered.slice(skip, skip + limit);

    return {
      questions: paginated,
      total: filtered.length,
      pages: Math.ceil(filtered.length / limit) || 1,
      availableLevels,
      availableTypes
    };
  }

  async getQuestionById(id: string): Promise<any | null> {
    const allItems = this.getAllQuestionsFromFiles();
    const found = allItems.find(i => i.question.id === id);
    if (!found) return null;

    const q = found.question as any;
    return {
      _id: q.id,
      id: q.id,
      question_text: q.question_text || q.text || '',
      text: q.text || q.question_text || '',
      category: q.category || '',
      points: q.points || 1,
      explanation: q.explanation || '',
      image_url: q.image_url || '',
      required: !!q.required,
      question_type: q.question_type || q.type || 'single_choice',
      type: q.type || q.question_type || 'single_choice',
      levelId: found.levelId,
      options: Array.isArray(q.options) ? q.options : [],
      correct_answer: Array.isArray(q.correct_answer)
        ? q.correct_answer
        : (q.correct_answer ? [q.correct_answer] : []),
      statements: Array.isArray(q.statements) ? q.statements : [],
      zones: Array.isArray(q.zones) ? q.zones : []
    };
  }

  async updateQuestionById(id: string, data: Record<string, any>): Promise<boolean> {
    return true;
  }

  async deleteQuestionById(id: string): Promise<boolean> {
    return true;
  }

  async createQuestionForTest(testId: string, data: Record<string, any>): Promise<any> {
    const newQuestionId = data.id || `Q_${Date.now()}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    return {
      _id: `q_${Date.now()}`,
      ...data,
      id: newQuestionId,
      levelId: testId,
      category: data.category || 'General',
      createdAt: new Date()
    };
  }

  async attachQuestionsToTest(testId: string, questionIds: string[]): Promise<boolean> {
    return true;
  }

  async listQuestionBankForImport(filter: { createdBy?: string; tags?: string[]; search?: string }): Promise<any[]> {
    return [];
  }

  // --- Admin Stats Overview ---

  async getStats(): Promise<AdminStats> {
    const levels = await this.listLevels();
    const totalTests = levels.length;
    const totalQuestions = levels.reduce((sum, l) => sum + l.questionCount, 0);

    return {
      totalUsers: 3,
      totalTests,
      totalQuestions,
      totalSubmissions: 0,
      roleCounts: {
        admin: 1,
        educator: 1,
        user: 1
      }
    };
  }

  async getEducatorStats(userId: string, email?: string): Promise<EducatorStats> {
    return {
      totalTestsCreated: 0,
      totalAttempts: 0,
      distinctStudents: 0,
      averageScore: 0,
      mostAttemptedAssessment: null
    };
  }

  async getSiteSettings(): Promise<SiteSettings> {
    return {
      _id: 'global_site_settings',
      siteName: 'Questify',
      siteTagline: 'Digital Skills Assessment & Interactive Testing Engine',
      supportEmail: 'support@questify.edu',
      footerText: '© 2026 Questify Assessment Systems. All rights reserved.',
      maintenanceMode: false,
      maintenanceTitle: 'System Under Scheduled Maintenance',
      maintenanceMessage: 'Questify is currently undergoing routine maintenance. Please check back shortly.',
      maintenanceAllowedRoles: ['admin'],
      maintenanceEstimatedEndTime: '',
      allowRegistration: true,
      defaultUserRole: 'user',
      allowedEmailDomains: '',
      allowGuestPractice: true,
      announcement: {
        enabled: false,
        title: 'Platform Update',
        message: '',
        type: 'info',
        dismissible: true,
        linkUrl: '',
        linkLabel: ''
      },
      defaultPassingThreshold: 70,
      defaultDurationMinutes: 30
    };
  }

  async updateSiteSettings(updates: Partial<SiteSettings>): Promise<SiteSettings> {
    const current = await this.getSiteSettings();
    return { ...current, ...updates };
  }
}
