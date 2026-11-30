// scripts/process-user-csvs.ts — Process and import CSVs according to RULES.md and user specifications
import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { MongoClient } from 'mongodb';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';
import dotenv from 'dotenv';
import { computeAnswerHashServer } from '../lib/answer-hash';
import { normalizeQuestionType, extractQuestionCorrectAnswer, evaluateQuestionAnswer } from '../lib/question-types';
import { stripAnswerKey, Question } from '../lib/types';

// 1. Ensure URI is read exclusively from .env.local
const envLocalPath = path.join(process.cwd(), '.env.local');
if (!fs.existsSync(envLocalPath)) {
  throw new Error('CRITICAL: .env.local not found! URI must only come from .env.local');
}
const envConfig = dotenv.parse(fs.readFileSync(envLocalPath));
const MONGODB_URI = envConfig.MONGODB_URI;
if (!MONGODB_URI) {
  throw new Error('CRITICAL: MONGODB_URI missing in .env.local');
}

function safeParseJSON(str: string | undefined | null): any {
  if (!str || str.trim() === '') return undefined;
  try {
    return JSON.parse(str);
  } catch (e) {
    return undefined;
  }
}

function generateQuestionId(batchIndex: number, rowIndex: number): string {
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `Q_${Date.now()}_${batchIndex}_${rowIndex}_${rand}`;
}

interface CsvFileJob {
  filename: string;
  testTitle: string;
  description: string;
  category: string;
  tags: string[];
  difficulty: 'Easy' | 'Medium' | 'Hard';
  duration: string;
  passing_threshold: number;
  image_url: string;
}

const CSV_JOBS: CsvFileJob[] = [
  {
    filename: 'level2_ot_5.csv',
    testTitle: 'LEVEL 2 - ÔN TẬP 5',
    description: 'Bộ đề ôn tập IC3 GS6 Level 2 - Phần 5 (Bảo mật, FOMO, Công thái học, Mã hóa & Quản trị dữ liệu)',
    category: 'Technology Foundations',
    tags: ['LV2', 'OT5', 'IC3 GS6', 'Technology Foundations'],
    difficulty: 'Medium',
    duration: '45m',
    passing_threshold: 75,
    image_url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop'
  },
  {
    filename: 'level2_ot_4.csv',
    testTitle: 'LEVEL 2 - ÔN TẬP 4',
    description: 'Bộ đề ôn tập IC3 GS6 Level 2 - Phần 4 (Cộng tác số, Co-Authoring, MS Word/Excel/PowerPoint, Webinar & Email)',
    category: 'Collaboration',
    tags: ['LV2', 'OT4', 'IC3 GS6', 'Collaboration'],
    difficulty: 'Medium',
    duration: '45m',
    passing_threshold: 75,
    image_url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop'
  },
  {
    filename: 'level2_ot_3.csv',
    testTitle: 'LEVEL 2 - ÔN TẬP 3',
    description: 'Bộ đề ôn tập IC3 GS6 Level 2 - Phần 3 (Nghi thức giao tiếp, Bản quyền Creative Commons, Macro & Đánh giá nguồn tin)',
    category: 'Information Management',
    tags: ['LV2', 'OT3', 'IC3 GS6', 'Information Management'],
    difficulty: 'Medium',
    duration: '45m',
    passing_threshold: 75,
    image_url: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&auto=format&fit=crop'
  },
  {
    filename: 'level2_ot_2.csv',
    testTitle: 'LEVEL 2 - ÔN TẬP 2',
    description: 'Bộ đề ôn tập IC3 GS6 Level 2 - Phần 2 (Email Cc/Bcc, Ví điện tử, File Explorer, Trợ năng & Đạo đức số)',
    category: 'Communication',
    tags: ['LV2', 'OT2', 'IC3 GS6', 'Communication'],
    difficulty: 'Medium',
    duration: '45m',
    passing_threshold: 75,
    image_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop'
  },
  {
    filename: 'level2_ot_1.csv',
    testTitle: 'LEVEL 2 - ÔN TẬP 1',
    description: 'Bộ đề ôn tập IC3 GS6 Level 2 - Phần 1 (Phần cứng, Máy in Laser/Phun, Google Calendar, CPU/GPU & SSO)',
    category: 'Technology Foundations',
    tags: ['LV2', 'OT1', 'IC3 GS6', 'Technology Foundations'],
    difficulty: 'Medium',
    duration: '45m',
    passing_threshold: 75,
    image_url: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop'
  }
];

async function run() {
  console.log('Connecting to MongoDB...');
  assertSafeScriptDatabase(resolveScriptDbName(undefined, MONGODB_URI));
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);

  const qCollection = db.collection('questions');
  const testCollection = db.collection('tests');

  const countBeforeQuestions = await qCollection.countDocuments();
  const countBeforeTests = await testCollection.countDocuments();

  const fileReports: any[] = [];
  const createdTestsJson: any[] = [];
  const sampleQuestionPerType: Record<string, any> = {};

  // Track existing question texts to avoid duplicate insertions
  const existingQuestions = await qCollection.find({}, { projection: { question_text: 1, legacyId: 1, id: 1 } }).toArray();
  const existingTexts = new Set(existingQuestions.map(q => (q.question_text || '').trim().toLowerCase()));
  const existingLegacyIds = new Set(existingQuestions.map(q => (q.legacyId || q.id || '').trim()));

  let batchIdx = 0;

  for (const job of CSV_JOBS) {
    batchIdx++;
    const importBatchId = `batch_${path.basename(job.filename, '.csv')}_${Date.now()}`;
    const newTestId = `test_${path.basename(job.filename, '.csv')}`;
    const filePath = path.join(process.cwd(), 'data', 'raw', job.filename);

    if (!fs.existsSync(filePath)) {
      console.error(`File missing: ${filePath}`);
      continue;
    }

    const csvContent = fs.readFileSync(filePath, 'utf-8');
    const records: any[] = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      relax_column_count: true,
      trim: false
    });

    const totalLines = records.length;
    let addedCount = 0;
    const rejectedList: { row: number; legacyId: string; reason: string }[] = [];
    const questionIdsForTest: string[] = [];

    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      const legacyId = (row.id || '').trim();
      const rawText = (row.question_text || '').trim();

      if (!rawText) {
        rejectedList.push({ row: i + 2, legacyId, reason: 'Dòng rỗng hoặc thiếu question_text' });
        continue;
      }

      const normTextKey = rawText.toLowerCase();

      // Check if duplicate in same batch
      if (questionIdsForTest.length > 0 && existingTexts.has(normTextKey) && existingLegacyIds.has(legacyId)) {
        // If question with same legacyId and text is already in DB, we can link it or skip
        // In this case, if already in DB, reuse or skip
        rejectedList.push({ row: i + 2, legacyId, reason: `Câu trùng đã tồn tại trong DB (legacyId: ${legacyId})` });
        continue;
      }

      const rawType = (row.question_type || '').trim();
      const qType = normalizeQuestionType(rawType);

      const generatedQId = generateQuestionId(batchIdx, i + 1);

      let rawOptions = safeParseJSON(row.options);
      let rawCorrect = safeParseJSON(row.correct_answer);
      let rawOrderGroup = safeParseJSON(row.order_group);
      let rawMetadata = safeParseJSON(row.metadata);

      const explanation = (row.explanation || '').trim() || undefined;
      const category = (row.category || '').trim() || job.category;
      const points = parseInt(row.points || '10', 10) || 10;
      const required = String(row.required).toLowerCase() === 'true';
      const imageUrl = (row.image_url || '').trim() || undefined;

      let tags: string[] = [...job.tags];
      if (row.tags) {
        const parsedTags = safeParseJSON(row.tags);
        if (Array.isArray(parsedTags)) {
          tags = [...new Set([...tags, ...parsedTags])];
        } else if (typeof row.tags === 'string' && row.tags.trim()) {
          tags.push(row.tags.trim());
        }
      }

      const qDoc: any = {
        id: generatedQId,
        legacyId: legacyId || undefined,
        importBatchId,
        testId: newTestId,
        levelId: newTestId,
        question_text: rawText,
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

      // Type-specific field mapping per RULES & user instructions
      switch (qType) {
        case 'matching': {
          qDoc.options = [];
          // matching: tách cặp từ correct_answer theo dấu | đầu tiên
          let pairs: string[] = [];
          if (Array.isArray(rawCorrect)) {
            pairs = rawCorrect;
          } else if (Array.isArray(rawOptions) && rawOptions.length > 0 && String(rawOptions[0]).includes('|')) {
            pairs = rawOptions;
          }

          // Canonical formatting splitting at first '|'
          qDoc.correct_answer = pairs.map(p => {
            const str = String(p);
            const idx = str.indexOf('|');
            if (idx === -1) return str.trim();
            const left = str.slice(0, idx).trim();
            const right = str.slice(idx + 1).trim();
            return `${left}|${right}`;
          });
          break;
        }

        case 'multiple_true_false': {
          // multiple_true_false: lấy phát biểu từ order_group (hoặc options nếu order_group rỗng)
          let stmts: string[] = [];
          if (Array.isArray(rawOrderGroup) && rawOrderGroup.length > 0) {
            stmts = rawOrderGroup;
          } else if (Array.isArray(rawOptions) && rawOptions.length > 2) {
            stmts = rawOptions;
          }

          let ansList: any[] = [];
          if (Array.isArray(rawCorrect)) {
            ansList = rawCorrect;
          }

          qDoc.statements = stmts;
          qDoc.options = ['True', 'False'];
          qDoc.correct_answer = ansList;
          break;
        }

        case 'matrix_choice': {
          let stmts: string[] = [];
          if (Array.isArray(rawOrderGroup) && rawOrderGroup.length > 0) {
            stmts = rawOrderGroup;
          }

          let colOptions: string[] = ['Đúng', 'Sai'];
          if (Array.isArray(rawOptions) && rawOptions.length > 0) {
            colOptions = rawOptions;
          }

          let ansList: any[] = [];
          if (Array.isArray(rawCorrect)) {
            ansList = rawCorrect;
          }

          qDoc.statements = stmts;
          qDoc.options = colOptions;
          qDoc.correct_answer = ansList;
          break;
        }

        case 'ordering': {
          // ordering: correct_answer là thứ tự đúng; options ban đầu xáo
          let steps: string[] = [];
          if (Array.isArray(rawCorrect) && rawCorrect.length > 0) {
            steps = rawCorrect;
          } else if (Array.isArray(rawOptions) && rawOptions.length > 0) {
            steps = rawOptions;
          }

          qDoc.correct_answer = steps;
          // Initial options can be same or shuffled
          qDoc.options = Array.isArray(rawOptions) && rawOptions.length > 0 ? rawOptions : steps;
          break;
        }

        case 'hotspot': {
          // hotspot: lấy vùng từ metadata, chặn tọa độ âm về 0
          let rawZones: any[] = [];
          if (Array.isArray(rawMetadata) && rawMetadata.length > 0) {
            rawZones = rawMetadata;
          } else if (Array.isArray(rawCorrect) && rawCorrect.length > 0 && typeof rawCorrect[0] === 'object') {
            rawZones = rawCorrect;
          }

          const sanitizedZones = rawZones.map((z: any, zIdx: number) => ({
            id: z.id || `zone_${Date.now()}_${zIdx}`,
            label: z.label || `Zone ${zIdx + 1}`,
            x: Math.max(0, Number(z.x) || 0),
            y: Math.max(0, Number(z.y) || 0),
            width: Math.max(0, Number(z.width) || 0),
            height: Math.max(0, Number(z.height) || 0),
            isCorrect: Boolean(z.isCorrect)
          }));

          qDoc.zones = sanitizedZones;
          qDoc.options = [];
          qDoc.correct_answer = sanitizedZones.filter(z => z.isCorrect).map(z => z.id);
          break;
        }

        case 'single_choice':
        case 'multiple_choice':
        default: {
          qDoc.options = Array.isArray(rawOptions) ? rawOptions : [];
          if (Array.isArray(rawCorrect)) {
            qDoc.correct_answer = rawCorrect;
          } else if (rawCorrect !== undefined && rawCorrect !== null) {
            qDoc.correct_answer = [String(rawCorrect)];
          } else {
            qDoc.correct_answer = [];
          }
          break;
        }
      }

      // Compute deterministic hash
      try {
        const canonical = extractQuestionCorrectAnswer(qDoc);
        qDoc.correctAnswerHash = computeAnswerHashServer(qDoc.question_type, canonical);
      } catch (err: any) {
        console.warn(`Hash computation warning on ${generatedQId}: ${err.message}`);
      }

      // Insert question into DB
      await qCollection.insertOne(qDoc);
      existingTexts.add(normTextKey);
      if (legacyId) existingLegacyIds.add(legacyId);

      questionIdsForTest.push(generatedQId);
      addedCount++;

      // Save sample question per type for reporting
      if (!sampleQuestionPerType[qType]) {
        sampleQuestionPerType[qType] = qDoc;
      }
    }

    // Create & Upsert Test Document
    const testDoc = {
      id: newTestId,
      title: job.testTitle,
      description: job.description,
      category: job.category,
      tags: job.tags,
      difficulty: job.difficulty,
      duration: job.duration,
      passing_threshold: job.passing_threshold,
      image_url: job.image_url,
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
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await testCollection.updateOne(
      { id: newTestId },
      { $set: testDoc },
      { upsert: true }
    );

    createdTestsJson.push(testDoc);

    fileReports.push({
      filename: job.filename,
      testId: newTestId,
      testTitle: job.testTitle,
      importBatchId,
      totalLines,
      addedCount,
      rejectedCount: rejectedList.length,
      rejectedReasons: rejectedList
    });
  }

  const countAfterQuestions = await qCollection.countDocuments();
  const countAfterTests = await testCollection.countDocuments();

  // Test grading response for 1 question of every type
  console.log('\n=== Testing Real Grading & Client Payload Sanitization ===');
  const gradingLiveResults: any[] = [];

  for (const [type, sampleQ] of Object.entries(sampleQuestionPerType)) {
    // 1. Check client payload sanitization
    const clientSafeQ = stripAnswerKey(sampleQ as Question);
    const hasExposedAnswer = (clientSafeQ as any).correct_answer !== undefined || (clientSafeQ as any).explanation !== undefined;
    let hasExposedHotspotIsCorrect = false;
    if (clientSafeQ.question_type === 'hotspot' && Array.isArray((clientSafeQ as any).zones)) {
      hasExposedHotspotIsCorrect = (clientSafeQ as any).zones.some((z: any) => z.isCorrect !== undefined);
    }

    // 2. Perform live server evaluation
    const canonicalAnswer = extractQuestionCorrectAnswer(sampleQ);
    const isCorrectResult = evaluateQuestionAnswer(sampleQ, canonicalAnswer);

    gradingLiveResults.push({
      questionType: type,
      questionId: sampleQ.id,
      legacyId: sampleQ.legacyId,
      canonicalAnswer,
      computedHash: sampleQ.correctAnswerHash,
      evaluatedCorrect: isCorrectResult,
      clientPayloadSecure: !hasExposedAnswer && !hasExposedHotspotIsCorrect
    });
  }

  const finalOutput = {
    databaseSummary: {
      questionsBefore: countBeforeQuestions,
      questionsAfter: countAfterQuestions,
      questionsAddedNet: countAfterQuestions - countBeforeQuestions,
      testsBefore: countBeforeTests,
      testsAfter: countAfterTests
    },
    fileReports,
    createdTestsJson,
    sampleQuestionPerType,
    gradingLiveResults
  };

  fs.writeFileSync(
    path.join(process.cwd(), 'data', 'import_report_final.json'),
    JSON.stringify(finalOutput, null, 2),
    'utf-8'
  );

  console.log('\n=== IMPORT COMPLETE ===');
  console.log(JSON.stringify(finalOutput.databaseSummary, null, 2));

  await client.close();
}

run().catch(err => {
  console.error('Fatal import error:', err);
  process.exit(1);
});
