// scripts/import-all-csvs.ts — Comprehensive importer for Level 1, 2, 3 CSVs into MongoDB with hash calculation & test setup
import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { MongoClient } from 'mongodb';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';
import { computeAnswerHashServer } from '../lib/answer-hash';
import { normalizeQuestionType, extractQuestionCorrectAnswer } from '../lib/question-types';

function safeParseJSON(str: string | undefined | null): any {
  if (!str || str.trim() === '') return undefined;
  try {
    return JSON.parse(str);
  } catch (e) {
    return undefined;
  }
}

interface RawCsvQuestion {
  id: string;
  question_text: string;
  question_type: string;
  options?: string;
  correct_answer?: string;
  order_group?: string;
  image_url?: string;
  metadata?: string;
  required?: string;
  explanation?: string;
  category?: string;
  tags?: string;
  points?: string;
  source?: string;
}

interface ProcessedQuestion {
  id: string;
  question_text: string;
  question_type: string;
  options: any[];
  correct_answer: any;
  statements?: string[];
  zones?: any[];
  order_group?: string[];
  image_url?: string;
  explanation?: string;
  category?: string;
  tags?: string[];
  points: number;
  required: boolean;
  correctAnswerHash?: string;
  createdAt: string;
  updatedAt: string;
}

function processCsvFile(filePath: string, defaultCategory: string, defaultTag: string): ProcessedQuestion[] {
  if (!fs.existsSync(filePath)) {
    console.warn(`File not found: ${filePath}`);
    return [];
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  if (!content.trim()) return [];

  const records: RawCsvQuestion[] = parse(content, {
    columns: true,
    skip_empty_lines: true,
    relax_column_count: true,
    trim: false
  });

  const questions: ProcessedQuestion[] = [];

  for (let i = 0; i < records.length; i++) {
    const row = records[i];
    const qId = (row.id || '').trim();
    if (!qId) continue;

    const rawType = (row.question_type || '').trim();
    const qType = normalizeQuestionType(rawType);

    let rawOptions = safeParseJSON(row.options);
    let rawCorrect = safeParseJSON(row.correct_answer);
    let rawOrderGroup = safeParseJSON(row.order_group);
    let rawMetadata = safeParseJSON(row.metadata);

    const questionText = (row.question_text || '').trim();
    const explanation = (row.explanation || '').trim() || undefined;
    const category = (row.category || '').trim() || defaultCategory;
    const points = parseInt(row.points || '10', 10) || 10;
    const required = String(row.required).toLowerCase() === 'true';
    const imageUrl = (row.image_url || '').trim() || undefined;

    let tags: string[] = [];
    if (row.tags) {
      const parsedTags = safeParseJSON(row.tags);
      if (Array.isArray(parsedTags)) {
        tags = parsedTags;
      } else if (typeof row.tags === 'string' && row.tags.trim()) {
        tags = [row.tags.trim()];
      }
    }
    if (!tags.includes(defaultTag)) {
      tags.push(defaultTag);
    }

    const q: ProcessedQuestion = {
      id: qId,
      question_text: questionText,
      question_type: qType,
      options: [],
      correct_answer: [],
      explanation,
      category,
      tags,
      points,
      required,
      image_url: imageUrl,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    switch (qType) {
      case 'matching': {
        q.options = [];
        if (Array.isArray(rawCorrect)) {
          q.correct_answer = rawCorrect;
        } else if (Array.isArray(rawOptions) && rawOptions.length > 0 && String(rawOptions[0]).includes('|')) {
          q.correct_answer = rawOptions;
        } else {
          q.correct_answer = [];
        }
        break;
      }

      case 'multiple_true_false': {
        let statements: string[] = [];
        if (Array.isArray(rawOrderGroup) && rawOrderGroup.length > 0) {
          statements = rawOrderGroup;
        } else if (Array.isArray(rawOptions) && rawOptions.length > 2) {
          statements = rawOptions;
        }

        let answers: any[] = [];
        if (Array.isArray(rawCorrect)) {
          answers = rawCorrect;
        }

        q.statements = statements;
        q.options = ['True', 'False'];
        q.correct_answer = answers;
        break;
      }

      case 'matrix_choice': {
        let statements: string[] = [];
        if (Array.isArray(rawOrderGroup) && rawOrderGroup.length > 0) {
          statements = rawOrderGroup;
        }

        let options: string[] = ['ĐÚNG', 'SAI'];
        if (Array.isArray(rawOptions) && rawOptions.length > 0) {
          options = rawOptions;
        }

        let answers: any[] = [];
        if (Array.isArray(rawCorrect)) {
          answers = rawCorrect;
        }

        q.statements = statements;
        q.options = options;
        q.correct_answer = answers;
        break;
      }

      case 'ordering': {
        if (Array.isArray(rawCorrect) && rawCorrect.length > 0) {
          q.correct_answer = rawCorrect;
        } else if (Array.isArray(rawOptions) && rawOptions.length > 0) {
          q.correct_answer = rawOptions;
        }

        if (Array.isArray(rawOptions) && rawOptions.length > 0) {
          q.options = rawOptions;
        } else {
          q.options = q.correct_answer;
        }
        break;
      }

      case 'hotspot': {
        let zones: any[] = [];
        if (Array.isArray(rawMetadata) && rawMetadata.length > 0) {
          zones = rawMetadata;
        } else if (Array.isArray(rawCorrect) && rawCorrect.length > 0 && typeof rawCorrect[0] === 'object') {
          zones = rawCorrect;
        }
        q.zones = zones;
        q.options = [];
        q.correct_answer = zones.filter((z: any) => z.isCorrect).map((z: any) => z.id || z.label);
        break;
      }

      case 'single_choice':
      case 'multiple_choice':
      default: {
        if (Array.isArray(rawOptions)) {
          q.options = rawOptions;
        } else {
          q.options = [];
        }

        if (Array.isArray(rawCorrect)) {
          q.correct_answer = rawCorrect;
        } else if (rawCorrect !== undefined && rawCorrect !== null) {
          q.correct_answer = [String(rawCorrect)];
        } else {
          q.correct_answer = [];
        }
        break;
      }
    }

    // Compute canonical answer hash
    try {
      const canonicalCorrect = extractQuestionCorrectAnswer(q as any);
      q.correctAnswerHash = computeAnswerHashServer(q.question_type, canonicalCorrect);
    } catch (err: any) {
      console.warn(`Could not compute hash for question ${q.id}: ${err.message}`);
    }

    questions.push(q);
  }

  return questions;
}

interface TestConfig {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  difficulty: 'Easy' | 'Medium' | 'Hard';
  duration: string;
  passing_threshold: number;
  image_url: string;
  file: string;
}

const TEST_CONFIGS: TestConfig[] = [
  {
    id: 'test_level1_gm_1',
    title: 'LEVEL 1 - GMETRIX 1',
    description: 'Bộ đề luyện thi chuẩn IC3 GS6 Level 1 - GMETRIX Test 1 (45 câu hỏi)',
    category: 'Technology Basics',
    tags: ['LV1', 'GM1', 'Technology Basics', 'IC3 GS6'],
    difficulty: 'Easy',
    duration: '45m',
    passing_threshold: 70,
    image_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop',
    file: 'level1_gm_1.csv'
  },
  {
    id: 'test_level1_gm_2',
    title: 'LEVEL 1 - GMETRIX 2',
    description: 'Bộ đề luyện thi chuẩn IC3 GS6 Level 1 - GMETRIX Test 2 (45 câu hỏi)',
    category: 'Technology Basics',
    tags: ['LV1', 'GM2', 'Technology Basics', 'IC3 GS6'],
    difficulty: 'Medium',
    duration: '45m',
    passing_threshold: 70,
    image_url: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop',
    file: 'level1_gm_2.csv'
  },
  {
    id: 'test_level2_gm_1',
    title: 'LEVEL 2 - GMETRIX 1',
    description: 'Bộ đề luyện thi chuẩn IC3 GS6 Level 2 - GMETRIX Test 1 (45 câu hỏi)',
    category: 'Technology Foundations',
    tags: ['LV2', 'GM1', 'Technology Foundations', 'IC3 GS6'],
    difficulty: 'Medium',
    duration: '45m',
    passing_threshold: 70,
    image_url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop',
    file: 'level2_gm_1.csv'
  },
  {
    id: 'test_level2_gm_2',
    title: 'LEVEL 2 - GMETRIX 2',
    description: 'Bộ đề luyện thi chuẩn IC3 GS6 Level 2 - GMETRIX Test 2 (45 câu hỏi)',
    category: 'Technology Foundations',
    tags: ['LV2', 'GM2', 'Technology Foundations', 'IC3 GS6'],
    difficulty: 'Medium',
    duration: '45m',
    passing_threshold: 70,
    image_url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop',
    file: 'level2_gm_2.csv'
  },
  {
    id: 'test_level3_gm_1',
    title: 'LEVEL 3 - GMETRIX 1',
    description: 'Bộ đề luyện thi chuẩn IC3 GS6 Level 3 - GMETRIX Test 1 (40 câu hỏi)',
    category: 'Digital Living',
    tags: ['LV3', 'GM1', 'Digital Living', 'IC3 GS6'],
    difficulty: 'Hard',
    duration: '50m',
    passing_threshold: 70,
    image_url: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop',
    file: 'level3_gm_1.csv'
  },
  {
    id: 'test_level3_gm_2',
    title: 'LEVEL 3 - GMETRIX 2',
    description: 'Bộ đề luyện thi chuẩn IC3 GS6 Level 3 - GMETRIX Test 2 (40 câu hỏi)',
    category: 'Digital Living',
    tags: ['LV3', 'GM2', 'Digital Living', 'IC3 GS6'],
    difficulty: 'Hard',
    duration: '50m',
    passing_threshold: 70,
    image_url: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800&auto=format&fit=crop',
    file: 'level3_gm_2.csv'
  }
];

async function main() {
  console.log('=== Starting Full CSV Import to MongoDB ===');
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://localhost:27017/applet';
  assertSafeScriptDatabase(resolveScriptDbName(undefined, uri));
  const client = new MongoClient(uri);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);

  const qCollection = db.collection('questions');
  const testCollection = db.collection('tests');

  const rawDir = path.join(process.cwd(), 'data', 'raw');
  const allQuestionIds: string[] = [];
  const testSummary: any[] = [];

  for (const cfg of TEST_CONFIGS) {
    const csvPath = path.join(rawDir, cfg.file);
    const questions = processCsvFile(csvPath, cfg.category, cfg.tags[0]);
    console.log(`Processing ${cfg.file}: Found ${questions.length} questions`);

    const qIdsForTest: string[] = [];

    for (const q of questions) {
      await qCollection.updateOne(
        { id: q.id },
        { $set: q },
        { upsert: true }
      );
      qIdsForTest.push(q.id);
      if (!allQuestionIds.includes(q.id)) {
        allQuestionIds.push(q.id);
      }
    }

    // Upsert the Test document
    const testDoc = {
      id: cfg.id,
      title: cfg.title,
      description: cfg.description,
      category: cfg.category,
      tags: cfg.tags,
      difficulty: cfg.difficulty,
      duration: cfg.duration,
      passing_threshold: cfg.passing_threshold,
      image_url: cfg.image_url,
      certificate_enabled: true,
      is_published: true,
      visibility: 'public',
      isPublic: true,
      allowedUsers: [],
      allowedModes: ['test', 'perfect', 'train'],
      createdBy: '6aa76181fb24f8fe2aac768c',
      accessControl: 'public',
      allowedGroups: [],
      allowedGroupIds: [],
      questionIds: qIdsForTest,
      updatedAt: new Date().toISOString()
    };

    await testCollection.updateOne(
      { id: testDoc.id },
      { $set: testDoc },
      { upsert: true }
    );

    testSummary.push({
      testId: cfg.id,
      title: cfg.title,
      questionCount: qIdsForTest.length,
      category: cfg.category,
      difficulty: cfg.difficulty
    });
  }

  // Create Mega All-in-One Comprehensive Master Test
  const megaTestDoc = {
    id: 'test_gmetrix_master_full',
    title: 'TỔNG HỢP TOÀN BỘ GMETRIX (LEVEL 1, 2, 3)',
    description: 'Bài kiểm tra tổng hợp toàn bộ 260 câu hỏi từ Level 1, Level 2, Level 3 Gmetrix. Hỗ trợ cả 3 chế độ: Luyện tập (Train), Thử thách 100% (Perfect Mode) và Thi thử (Test Mode).',
    category: 'Comprehensive Practice',
    tags: ['Master', 'All-in-One', 'LV1', 'LV2', 'LV3', 'Gmetrix'],
    difficulty: 'Hard',
    duration: '180m',
    passing_threshold: 80,
    image_url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop',
    certificate_enabled: true,
    is_published: true,
    visibility: 'public',
    isPublic: true,
    allowedUsers: [],
    allowedModes: ['test', 'perfect', 'train'],
    createdBy: '6aa76181fb24f8fe2aac768c',
    accessControl: 'public',
    allowedGroups: [],
    allowedGroupIds: [],
    questionIds: allQuestionIds,
    updatedAt: new Date().toISOString()
  };

  await testCollection.updateOne(
    { id: megaTestDoc.id },
    { $set: megaTestDoc },
    { upsert: true }
  );

  testSummary.push({
    testId: megaTestDoc.id,
    title: megaTestDoc.title,
    questionCount: allQuestionIds.length,
    category: megaTestDoc.category,
    difficulty: megaTestDoc.difficulty
  });

  const totalQuestionsInDb = await qCollection.countDocuments();
  const totalTestsInDb = await testCollection.countDocuments();

  console.log('\n========================================');
  console.log('         DATABASE IMPORT REPORT         ');
  console.log('========================================');
  console.table(testSummary);
  console.log(`Total questions in MongoDB: ${totalQuestionsInDb}`);
  console.log(`Total tests in MongoDB: ${totalTestsInDb}`);
  console.log('========================================\n');

  await client.close();
}

main().catch(err => {
  console.error('Fatal error during import:', err);
  process.exit(1);
});
