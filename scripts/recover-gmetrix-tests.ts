// scripts/recover-gmetrix-tests.ts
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
  legacyId?: string;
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
  importBatchId: string;
  testId: string;
  levelId: string;
  createdAt: string;
  updatedAt: string;
}

function processCsvFile(
  filePath: string,
  testId: string,
  batchId: string,
  defaultCategory: string,
  defaultTag: string
): ProcessedQuestion[] {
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
      legacyId: qId,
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
      importBatchId: batchId,
      testId,
      levelId: testId,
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

interface LevelConfig {
  testId: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  difficulty: 'Easy' | 'Medium' | 'Hard';
  duration: string;
  passing_threshold: number;
  image_url: string;
  files: { filename: string; defaultCategory: string; defaultTag: string }[];
}

const LEVEL_CONFIGS: LevelConfig[] = [
  {
    testId: 'test_gmetrix_level1',
    title: 'GMETRIX - LEVEL 1',
    description: 'Đề luyện thi chuẩn quốc tế IC3 GS6 GMetrix Level 1 (90 câu hỏi - Gồm GM Test 1 & GM Test 2)',
    category: 'Technology Foundations',
    tags: ['Level 1', 'LV1', 'GMetrix', 'IC3 GS6', 'Technology Foundations'],
    difficulty: 'Medium',
    duration: '90m',
    passing_threshold: 70,
    image_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop',
    files: [
      { filename: 'level1_gm_1.csv', defaultCategory: 'Technology Foundations', defaultTag: 'GM1' },
      { filename: 'level1_gm_2.csv', defaultCategory: 'Technology Foundations', defaultTag: 'GM2' }
    ]
  },
  {
    testId: 'test_gmetrix_level2',
    title: 'GMETRIX - LEVEL 2',
    description: 'Đề luyện thi chuẩn quốc tế IC3 GS6 GMetrix Level 2 (90 câu hỏi - Gồm GM Test 1 & GM Test 2)',
    category: 'Technology Foundations',
    tags: ['Level 2', 'LV2', 'GMetrix', 'IC3 GS6', 'Technology Foundations'],
    difficulty: 'Medium',
    duration: '90m',
    passing_threshold: 70,
    image_url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop',
    files: [
      { filename: 'level2_gm_1.csv', defaultCategory: 'Technology Foundations', defaultTag: 'GM1' },
      { filename: 'level2_gm_2.csv', defaultCategory: 'Technology Foundations', defaultTag: 'GM2' }
    ]
  },
  {
    testId: 'test_gmetrix_level3',
    title: 'GMETRIX - LEVEL 3',
    description: 'Đề luyện thi chuẩn quốc tế IC3 GS6 GMetrix Level 3 (80 câu hỏi - Gồm GM Test 1 & GM Test 2)',
    category: 'Digital Living',
    tags: ['Level 3', 'LV3', 'GMetrix', 'IC3 GS6', 'Digital Living'],
    difficulty: 'Hard',
    duration: '80m',
    passing_threshold: 70,
    image_url: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop',
    files: [
      { filename: 'level3_gm_1.csv', defaultCategory: 'Digital Living', defaultTag: 'GM1' },
      { filename: 'level3_gm_2.csv', defaultCategory: 'Digital Living', defaultTag: 'GM2' }
    ]
  }
];

export async function runRecovery() {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://localhost:27017/applet';
  assertSafeScriptDatabase(resolveScriptDbName(undefined, uri));
  const client = new MongoClient(uri);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);

  const qCollection = db.collection('questions');
  const testCollection = db.collection('tests');
  const deletedTests = db.collection('deleted_tests');

  const questionsCountBefore = await qCollection.countDocuments();
  console.log('=== DATA RECOVERY START ===');
  console.log(`Questions count in DB BEFORE recovery: ${questionsCountBefore}`);

  const rawDir = path.join(process.cwd(), 'data', 'raw');
  const levelReports: { level: string; testId: string; recoveredCount: number; skippedCount: number; batchId: string }[] = [];
  const createdTests: any[] = [];

  for (const lvl of LEVEL_CONFIGS) {
    const batchId = `batch_gmetrix_${lvl.testId}_${Date.now()}`;
    const questionIdsForTest: string[] = [];
    let recoveredCount = 0;
    let skippedCount = 0;

    for (const f of lvl.files) {
      const csvPath = path.join(rawDir, f.filename);
      const parsedQuestions = processCsvFile(csvPath, lvl.testId, batchId, f.defaultCategory, f.defaultTag);

      for (const q of parsedQuestions) {
        questionIdsForTest.push(q.id);
        const existing = await qCollection.findOne({ id: q.id });
        if (existing) {
          skippedCount++;
        } else {
          await qCollection.insertOne(q as any);
          recoveredCount++;
        }
      }
    }

    // Clean any tombstone in deleted_tests for this testId
    await deletedTests.deleteMany({
      $or: [
        { testId: lvl.testId },
        { testDocId: lvl.testId }
      ]
    });

    const testDoc = {
      id: lvl.testId,
      title: lvl.title,
      description: lvl.description,
      category: lvl.category,
      tags: lvl.tags,
      difficulty: lvl.difficulty,
      duration: lvl.duration,
      passing_threshold: lvl.passing_threshold,
      image_url: lvl.image_url,
      certificate_enabled: true,
      is_published: true,
      visibility: 'public',
      isPublic: true,
      accessCode: '',
      accessCodes: [],
      allowedUsers: [],
      allowedModes: ['test', 'perfect', 'train'],
      createdBy: '6a869fd6c489d9796f7c8744', // admin user
      accessControl: 'public',
      allowedGroups: [],
      allowedGroupIds: [],
      questionIds: questionIdsForTest,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await testCollection.updateOne(
      { id: lvl.testId },
      { $set: testDoc },
      { upsert: true }
    );

    createdTests.push(testDoc);
    levelReports.push({
      level: lvl.title,
      testId: lvl.testId,
      recoveredCount,
      skippedCount,
      batchId
    });
  }

  const questionsCountAfter = await qCollection.countDocuments();
  console.log(`Questions count in DB AFTER recovery: ${questionsCountAfter}`);
  console.log('Level recovery breakdown:', JSON.stringify(levelReports, null, 2));

  return {
    questionsCountBefore,
    questionsCountAfter,
    levelReports,
    createdTests
  };
}

if (process.argv[1] && process.argv[1].endsWith('recover-gmetrix-tests.ts')) {
  runRecovery()
    .then((result) => {
      console.log('RECOVERY RESULT:', JSON.stringify(result, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('RECOVERY ERROR:', err);
      process.exit(1);
    });
}
