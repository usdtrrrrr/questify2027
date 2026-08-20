import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { Question } from '../lib/types';

// Defensively parse JSON strings, returning undefined on failure instead of throwing
function safeParseJSON(str: string | undefined | null): any {
  if (!str || str.trim() === '') return undefined;
  try {
    return JSON.parse(str);
  } catch (e) {
    return undefined;
  }
}

// Type guard to validate a row against the expected Question shape
function isValidQuestion(q: any): q is Question {
  if (typeof q.id !== 'string' || !q.id) return false;
  if (typeof q.question_text !== 'string' || !q.question_text) return false;

  switch (q.question_type) {
    case 'matching':
      if (!Array.isArray(q.correct_answer)) return false;
      if (q.correct_answer.some((a: any) => typeof a !== 'string' || !a.includes('|'))) return false;
      break;
    case 'multiple_true_false':
    case 'matrix_choice':
      if (!Array.isArray(q.statements)) return false;
      if (!Array.isArray(q.options) || q.options.length !== 2) return false;
      if (!Array.isArray(q.correct_answer)) return false;
      break;
    case 'ordering':
      if (!Array.isArray(q.options) || q.options.length === 0) return false;
      if (!Array.isArray(q.correct_answer) || q.correct_answer.length === 0) return false;
      break;
    case 'hotspot':
      if (!Array.isArray(q.zones) || q.zones.length === 0) return false;
      break;
    case 'multiple_choice':
    case 'single_choice':
      if (!Array.isArray(q.options)) return false;
      if (!Array.isArray(q.correct_answer)) return false;
      break;
    default:
      return false; // Invalid or unsupported question type
  }

  return true;
}

function processFile(filename: string): { processed: number, written: number, rejected: number } {
  const RAW_CSV_PATH = path.join(process.cwd(), 'data', 'raw', filename);
  const baseName = path.basename(filename, '.csv');
  const OUTPUT_JSON_PATH = path.join(process.cwd(), 'data', `${baseName}.json`);
  const ERROR_LOG_PATH = path.join(process.cwd(), 'data', 'raw', `${baseName}-errors.log`);

  const fileContent = fs.readFileSync(RAW_CSV_PATH, 'utf-8');
  
  if (fileContent.trim() === '') {
    // Empty file handling
    return { processed: 0, written: 0, rejected: 0 };
  }

  let records: any[];
  try {
    records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      relax_column_count: true, // Handle shifted/mismatched columns gracefully without crashing
    });
  } catch (err: any) {
    console.error(`Fatal error parsing CSV structure in ${filename}:`, err.message);
    return { processed: 0, written: 0, rejected: 0 };
  }

  const validQuestions: Question[] = [];
  const errors: string[] = [];

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const rowId = record.id || `Row_${i + 2}`; // +2 because header is row 1

    try {
      // Fix duplicate metadata == imageUrl issue
      let metadata = record.metadata;
      if (metadata && record.image_url && metadata === record.image_url) {
        metadata = undefined;
      }

      // Build initial base question structure
      const q: any = {
        id: record.id,
        question_text: record.question_text,
        question_type: record.question_type,
        explanation: record.explanation || undefined,
        category: record.category?.trim() === 'Technology Foundations' ? 'Technology Basics' : (record.category || undefined),
        tags: safeParseJSON(record.tags) || undefined,
        points: record.points && !isNaN(parseInt(record.points, 10)) ? parseInt(record.points, 10) : undefined,
        image_url: record.image_url || undefined,
        required: record.required ? record.required.toLowerCase() === 'true' : undefined,
        metadata: safeParseJSON(metadata) || undefined,
      };

      // Safely parse arrays
      let options = safeParseJSON(record.options);
      let correctAnswer = safeParseJSON(record.correct_answer);
      let orderGroup = safeParseJSON(record.order_group);

      // Map multiple_true_false and matrix_choice
      if (q.question_type === 'multiple_true_false' || q.question_type === 'matrix_choice') {
        let statements = orderGroup || [];
        let labels = options || [];

        if (q.question_type === 'multiple_true_false') {
          // Previously, multiple_true_false statements were sometimes in options if orderGroup was empty
          if (statements.length === 0 && labels.length > 2) {
            statements = labels;
            labels = ["True", "False"];
          } else if (labels.length !== 2) {
            labels = ["True", "False"];
          }
        }

        if (labels.length !== 2) {
          labels = ["True", "False"]; // Safety fallback
        }

        q.statements = statements;
        q.options = labels;
        options = undefined;
        orderGroup = undefined;
      }

      if (q.question_type === 'hotspot') {
        q.zones = q.metadata || [];
        q.metadata = undefined;
      }

      // Fix matching duplicate order_group
      if (JSON.stringify(orderGroup) === JSON.stringify(correctAnswer)) {
        orderGroup = undefined;
      }

      if (options !== undefined) q.options = options;
      if (correctAnswer !== undefined) q.correct_answer = correctAnswer;
      if (orderGroup !== undefined) q.order_group = orderGroup;

      // Validate
      if (isValidQuestion(q)) {
        validQuestions.push(q as Question);
      } else {
        errors.push(`[${rowId}] Failed validation: Structure does not match Question type (Type: ${q.question_type}). Check for missing arrays or shifted columns.`);
      }
    } catch (err: any) {
      errors.push(`[${rowId}] Exception during processing: ${err.message}`);
    }
  }

  // Write valid data
  fs.writeFileSync(OUTPUT_JSON_PATH, JSON.stringify(validQuestions, null, 2), 'utf-8');

  // Write or clear errors
  if (errors.length > 0) {
    fs.writeFileSync(ERROR_LOG_PATH, errors.join('\n') + '\n', 'utf-8');
  } else {
    if (fs.existsSync(ERROR_LOG_PATH)) {
      fs.unlinkSync(ERROR_LOG_PATH);
    }
  }

  return {
    processed: records.length,
    written: validQuestions.length,
    rejected: errors.length
  };
}

function normalize() {
  const rawDir = path.join(process.cwd(), 'data', 'raw');
  
  if (!fs.existsSync(rawDir)) {
    fs.mkdirSync(rawDir, { recursive: true });
    console.log(`Created ${rawDir}. Please add CSV files and run again.`);
    return;
  }

  const files = fs.readdirSync(rawDir);
  const csvFiles = files.filter(f => f.match(/^level\d+_gm_\d+\.csv$/));

  if (csvFiles.length === 0) {
    console.log(`No matching CSV files found in ${rawDir}`);
    return;
  }

  const statsList: any[] = [];

  for (const filename of csvFiles) {
    const stats = processFile(filename);
    statsList.push({
      filename,
      ...stats
    });
  }

  console.table(statsList);
}

normalize();

