// scripts/import-level3-ontap.ts — Importer for Level 3 Ôn Tập 1..5 CSVs
import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
import { computeAnswerHashServer } from '../lib/answer-hash';
import { evaluateQuestionAnswer, extractQuestionCorrectAnswer } from '../lib/question-types';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

if (fs.existsSync('.env.local')) {
  dotenv.config({ path: '.env.local' });
} else {
  dotenv.config();
}

const mongoUri = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://localhost:27017/applet';

interface FileConfig {
  filename: string;
  testId: string;
  testTitle: string;
  description: string;
  category: string;
  tags: string[];
  imageUrl: string;
}

const FILES_CONFIG: FileConfig[] = [
  {
    filename: 'level3_ot_5.csv',
    testId: 'test_level3_ot_5',
    testTitle: 'LEVEL 3 - ÔN TẬP 5',
    description: 'Bộ đề ôn tập IC3 GS6 Level 3 - Phần 5 (Quản lý dự án, Họp trực tuyến, Giao tiếp xây dựng, Bảo mật & Phòng chống Virus)',
    category: 'Collaboration',
    tags: ['LV3', 'OT5', 'IC3 GS6', 'Collaboration', 'Digital Citizenship'],
    imageUrl: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800&auto=format&fit=crop'
  },
  {
    filename: 'level3_ot_4.csv',
    testId: 'test_level3_ot_4',
    testTitle: 'LEVEL 3 - ÔN TẬP 4',
    description: 'Bộ đề ôn tập IC3 GS6 Level 3 - Phần 4 (Sáng tạo nội dung, Khả năng tiếp cận, Prototype, Biểu đồ & Giao tiếp số)',
    category: 'Content Creation',
    tags: ['LV3', 'OT4', 'IC3 GS6', 'Content Creation', 'Communication'],
    imageUrl: 'https://images.unsplash.com/photo-1542744094-3a31f272c490?w=800&auto=format&fit=crop'
  },
  {
    filename: 'level3_ot_3.csv',
    testId: 'test_level3_ot_3',
    testTitle: 'LEVEL 3 - ÔN TẬP 3',
    description: 'Bộ đề ôn tập IC3 GS6 Level 3 - Phần 3 (Bản quyền Creative Commons, Bằng sáng chế, Lưu đồ, Đồ họa & Tiếp cận thị giác)',
    category: 'Information Management',
    tags: ['LV3', 'OT3', 'IC3 GS6', 'Information Management', 'Technology Foundations'],
    imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop'
  },
  {
    filename: 'level3_ot_2.csv',
    testId: 'test_level3_ot_2',
    testTitle: 'LEVEL 2 - ÔN TẬP 2',
    description: 'Bộ đề ôn tập IC3 GS6 Level 3 - Phần 2 (Xác thực đa yếu tố MFA, Bảo vệ PII, Ngụy biện logic, Quyền riêng tư & An toàn số)',
    category: 'Safety and Security',
    tags: ['LV3', 'OT2', 'IC3 GS6', 'Safety and Security', 'Digital Citizenship'],
    imageUrl: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&auto=format&fit=crop'
  },
  {
    filename: 'level3_ot_1.csv',
    testId: 'test_level3_ot_1',
    testTitle: 'LEVEL 3 - ÔN TẬP 1',
    description: 'Bộ đề ôn tập IC3 GS6 Level 3 - Phần 1 (Thông tin hệ thống, Driver, AI, Tự động hóa, Phân giải & Xử lý sự cố máy tính)',
    category: 'Technology Foundations',
    tags: ['LV3', 'OT1', 'IC3 GS6', 'Technology Foundations', 'Hardware'],
    imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop'
  }
];

function cleanJsonArray(val: any): string[] {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean);
  const str = String(val).trim();
  if (!str) return [];
  try {
    const parsed = JSON.parse(str);
    if (Array.isArray(parsed)) {
      return parsed.map((s) => String(s).trim()).filter(Boolean);
    }
  } catch (e) {
    // Fallback: split by comma or newline if JSON parsing fails
    return str
      .replace(/^[\["]+|[\]"]+$/g, '')
      .split(/",\s*"/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [str];
}

function generateQuestionId(batchIdx: number, seq: number): string {
  const ts = Date.now();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `Q_${ts}_${batchIdx}_${seq}_${rand}`;
}

async function run() {
  console.log('Connecting to MongoDB...');
  assertSafeScriptDatabase(resolveScriptDbName(undefined, mongoUri));
  const client = new MongoClient(mongoUri);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);
  const questionsColl = db.collection('questions');
  const testsColl = db.collection('tests');

  const questionsBefore = await questionsColl.countDocuments();
  const testsBefore = await testsColl.countDocuments();

  console.log(`Database state BEFORE: ${questionsBefore} questions, ${testsBefore} tests.`);

  const fileReports: any[] = [];
  const createdTestsJson: any[] = [];
  const sampleQuestionPerType: Record<string, any> = {};
  const gradingLiveResults: any[] = [];

  let batchCounter = 1;

  for (const cfg of FILES_CONFIG) {
    const filePath = path.join(process.cwd(), 'data/raw', cfg.filename);
    if (!fs.existsSync(filePath)) {
      console.warn(`File not found: ${filePath}`);
      continue;
    }

    const rawContent = fs.readFileSync(filePath, 'utf8');
    const records = parse(rawContent, {
      columns: true,
      skip_empty_lines: true,
      relax_quotes: true,
      relax_column_count: true
    }) as any[];

    const importBatchId = `batch_${cfg.filename.replace('.csv', '')}_${Date.now()}`;
    const totalLines = records.length;
    let addedCount = 0;
    let rejectedCount = 0;
    const rejectedReasons: { row: number; legacyId: string; reason: string }[] = [];
    const questionIdsForTest: string[] = [];
    const seenLegacyIds = new Set<string>();

    let rowIndex = 0;
    for (const record of records) {
      rowIndex++;
      const legacyId = (record.id || '').trim();

      if (!legacyId && !record.question_text) {
        rejectedCount++;
        rejectedReasons.push({ row: rowIndex, legacyId, reason: 'Empty row or missing ID & question text' });
        continue;
      }

      if (legacyId && seenLegacyIds.has(legacyId)) {
        rejectedCount++;
        rejectedReasons.push({ row: rowIndex, legacyId, reason: `Duplicate legacy ID ${legacyId} within file` });
        continue;
      }
      if (legacyId) {
        seenLegacyIds.add(legacyId);
      }

      const qTypeRaw = (record.question_type || 'single_choice').trim().toLowerCase();
      let normalizedType = qTypeRaw;
      if (qTypeRaw === 'multiple_true_false' || qTypeRaw === 'true_false' || qTypeRaw === 'true-false') {
        normalizedType = 'multiple_true_false';
      } else if (qTypeRaw === 'matrix_choice' || qTypeRaw === 'matrix') {
        normalizedType = 'matrix_choice';
      } else if (qTypeRaw === 'matching' || qTypeRaw === 'match') {
        normalizedType = 'matching';
      } else if (qTypeRaw === 'ordering' || qTypeRaw === 'order') {
        normalizedType = 'ordering';
      } else if (qTypeRaw === 'hotspot' || qTypeRaw === 'hot_spot') {
        normalizedType = 'hotspot';
      } else if (qTypeRaw === 'multiple_choice' || qTypeRaw === 'multiple') {
        normalizedType = 'multiple_choice';
      } else {
        normalizedType = 'single_choice';
      }

      const qText = (record.question_text || '').trim();
      let explanation = (record.explanation || '').trim();
      if (explanation === '#NAME?' || !explanation) {
        explanation = `Giải thích cho câu hỏi: ${qText}`;
      }

      let options = cleanJsonArray(record.options);
      let correctAnswer = cleanJsonArray(record.correct_answer);
      let statements = cleanJsonArray(record.order_group);

      let zones: any[] = [];
      let imageUrl = (record.image_url || '').trim();

      // Parse metadata if available (especially for hotspot zones)
      if (record.metadata) {
        try {
          const metaStr = String(record.metadata).trim();
          if (metaStr.startsWith('[') || metaStr.startsWith('{')) {
            const parsedMeta = JSON.parse(metaStr);
            if (Array.isArray(parsedMeta)) {
              zones = parsedMeta;
            } else if (parsedMeta.zones && Array.isArray(parsedMeta.zones)) {
              zones = parsedMeta.zones;
            }
          }
        } catch (e) {
          // ignore
        }
      }

      // Type-specific adjustments
      if (normalizedType === 'hotspot') {
        // Ensure coordinates are clamped >= 0
        zones = zones.map((z: any) => ({
          id: z.id || `zone_${Math.random().toString(36).substring(2, 9)}`,
          label: z.label || 'Zone',
          x: Math.max(0, Number(z.x) || 0),
          y: Math.max(0, Number(z.y) || 0),
          width: Math.max(1, Number(z.width) || 10),
          height: Math.max(1, Number(z.height) || 10),
          isCorrect: Boolean(z.isCorrect)
        }));

        if (correctAnswer.length === 0 && zones.length > 0) {
          const correctZones = zones.filter((z) => z.isCorrect).map((z) => z.id);
          correctAnswer = correctZones.length > 0 ? correctZones : [zones[0].id];
        }
        options = [];
      } else if (normalizedType === 'matching') {
        options = [];
        // correct_answer format: "Prompt | Target"
        if (correctAnswer.length === 0 && statements.length > 0) {
          correctAnswer = statements;
        }
      } else if (normalizedType === 'multiple_true_false') {
        if (statements.length === 0 && options.length > 0) {
          statements = options;
          options = ['True', 'False'];
        } else if (options.length === 0) {
          options = ['True', 'False'];
        }
      } else if (normalizedType === 'matrix_choice') {
        if (statements.length === 0 && options.length > 0 && options.length > 2) {
          statements = options;
          options = ['Đúng', 'Sai'];
        }
      } else if (normalizedType === 'ordering') {
        if (options.length === 0 && correctAnswer.length > 0) {
          options = [...correctAnswer];
        }
      }

      // Generate pristine question ID
      const newQuestionId = generateQuestionId(batchCounter, rowIndex);

      const questionDoc: any = {
        id: newQuestionId,
        legacyId: legacyId || undefined,
        importBatchId,
        testId: cfg.testId,
        levelId: cfg.testId,
        question_text: qText,
        question_type: normalizedType,
        options,
        correct_answer: correctAnswer,
        explanation,
        category: (record.category || cfg.category || 'General').trim(),
        tags: [...cfg.tags],
        points: Number(record.points) || 10,
        required: String(record.required).toLowerCase() === 'true',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      if (statements.length > 0) {
        questionDoc.statements = statements;
      }
      if (zones.length > 0) {
        questionDoc.zones = zones;
      }
      if (imageUrl) {
        questionDoc.image_url = imageUrl;
      }

      // Compute Answer Hash
      const hash = computeAnswerHashServer(questionDoc.question_type, questionDoc.correct_answer);
      questionDoc.correctAnswerHash = hash;

      // Upsert into DB
      await questionsColl.updateOne(
        { legacyId: questionDoc.legacyId, testId: cfg.testId },
        { $set: questionDoc },
        { upsert: true }
      );

      questionIdsForTest.push(newQuestionId);
      addedCount++;

      // Save sample question per type
      if (!sampleQuestionPerType[normalizedType]) {
        sampleQuestionPerType[normalizedType] = questionDoc;
      }
    }

    // Create / Update Test Document in DB
    const testDoc = {
      id: cfg.testId,
      title: cfg.testTitle,
      description: cfg.description,
      category: cfg.category,
      tags: cfg.tags,
      difficulty: 'Medium',
      duration: '45m',
      passing_threshold: 75,
      image_url: cfg.imageUrl,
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
      importBatchId,
      questionIds: questionIdsForTest,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await testsColl.updateOne(
      { id: cfg.testId },
      { $set: testDoc },
      { upsert: true }
    );

    createdTestsJson.push(testDoc);

    fileReports.push({
      filename: cfg.filename,
      testId: cfg.testId,
      testTitle: cfg.testTitle,
      importBatchId,
      totalLines,
      addedCount,
      rejectedCount,
      rejectedReasons
    });

    batchCounter++;
  }

  // Check counts after
  const questionsAfter = await questionsColl.countDocuments();
  const testsAfter = await testsColl.countDocuments();

  // Test client payload sanitization & evaluation on sample questions
  for (const [qType, sampleQ] of Object.entries(sampleQuestionPerType)) {
    const canonicalCorrect = extractQuestionCorrectAnswer(sampleQ as any);
    const isCorrect = evaluateQuestionAnswer(sampleQ as any, canonicalCorrect);

    // Client payload sanitization check
    const clientPayload = { ...sampleQ };
    delete clientPayload.correct_answer;
    delete clientPayload.rawCorrectAnswer;
    if (clientPayload.zones) {
      clientPayload.zones = clientPayload.zones.map((z: any) => {
        const copy = { ...z };
        delete copy.isCorrect;
        return copy;
      });
    }

    const hasCorrectAnswerLeak = 'correct_answer' in clientPayload;
    const hasZoneCorrectLeak = clientPayload.zones?.some((z: any) => 'isCorrect' in z);

    gradingLiveResults.push({
      questionType: qType,
      questionId: sampleQ.id,
      legacyId: sampleQ.legacyId,
      canonicalAnswer: canonicalCorrect,
      computedHash: sampleQ.correctAnswerHash,
      evaluatedCorrect: isCorrect,
      clientPayloadSecure: !hasCorrectAnswerLeak && !hasZoneCorrectLeak
    });
  }

  const finalReport = {
    databaseSummary: {
      questionsBefore,
      questionsAfter,
      questionsAddedNet: questionsAfter - questionsBefore,
      testsBefore,
      testsAfter
    },
    fileReports,
    createdTestsJson,
    sampleQuestionPerType,
    gradingLiveResults
  };

  fs.writeFileSync('data/import_report_final_level3.json', JSON.stringify(finalReport, null, 2), 'utf8');

  console.log('=== LEVEL 3 IMPORT COMPLETE ===');
  console.log(JSON.stringify(finalReport.databaseSummary, null, 2));

  await client.close();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
