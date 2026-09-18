import Papa from 'papaparse';

export interface ColumnMappingConfig {
  question_text?: string;
  question_type?: string;
  option_columns?: string[]; // e.g. ['Option A', 'Option B', 'Option C', 'Option D']
  options_single_column?: string; // e.g. 'Options' delimited by | or ; or \n
  correct_answer?: string;
  explanation?: string;
  points?: string;
  difficulty?: string;
  category?: string;
  tags?: string;
}

export interface MissingColumnStrategies {
  defaultType: string; // e.g. 'single_choice'
  autoInferType: boolean; // true
  defaultPoints: number; // 1
  defaultDifficulty: string; // 'medium'
  defaultCategory: string; // 'General' or target test category
}

export interface DetectedColumnResult {
  headers: string[];
  mapping: ColumnMappingConfig;
  missingDatabaseFields: {
    field: string;
    label: string;
    required: boolean;
    suggestion: string;
  }[];
  sampleRows: Record<string, any>[];
  detectedFormat: 'multi_option_columns' | 'single_delimited_options' | 'unknown';
}

export interface ParsedQuestionRow {
  rowNumber: number;
  status: 'valid' | 'warning' | 'error';
  question_text: string;
  question_type: string;
  options: string[];
  correct_answer: string[];
  explanation: string;
  points: number;
  difficulty: string;
  category: string;
  tags: string[];
  issues: string[];
  raw: Record<string, any>;
}

// Normalized matching patterns for both English and Vietnamese
const MATCH_PATTERNS = {
  question_text: [
    'question', 'question_text', 'questiontext', 'prompt', 'title', 'content', 'cau hoi', 'câu hỏi',
    'nội dung', 'noi dung', 'đề bài', 'de bai', 'text', 'item', 'query', 'de_bai', 'cau_hoi'
  ],
  question_type: [
    'type', 'question_type', 'questiontype', 'loại', 'loai', 'loại câu hỏi', 'loai cau hoi', 'format', 'kind'
  ],
  options_single: [
    'options', 'choices', 'answers', 'lựa chọn', 'lua chon', 'các phương án', 'danh sách đáp án', 'choices_list'
  ],
  correct_answer: [
    'correct_answer', 'correctanswer', 'correct', 'answer', 'key', 'đáp án đúng', 'dap an dung',
    'đáp án', 'dap an', 'solution', 'right answer', 'answer key', 'dap_an', 'key_answer'
  ],
  explanation: [
    'explanation', 'explain', 'rationale', 'giải thích', 'giai thich', 'lời giải', 'note', 'feedback', 'giai_thich'
  ],
  points: [
    'points', 'point', 'score', 'điểm', 'diem', 'weight', 'mark', 'diem_so'
  ],
  difficulty: [
    'difficulty', 'level', 'độ khó', 'do kho', 'tier', 'do_kho'
  ],
  category: [
    'category', 'topic', 'chủ đề', 'chu de', 'domain', 'unit', 'subject', 'chu_de'
  ],
  tags: [
    'tags', 'tag', 'keywords', 'nhãn', 'từ khóa', 'tu khoa'
  ]
};

function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .trim()
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ');
}

/**
 * Automatically inspects CSV headers and sample data to detect column mappings
 * and identify what the database expects that might be missing in the CSV.
 */
export function autoDetectCsvColumns(
  headers: string[],
  sampleRows: Record<string, any>[] = []
): DetectedColumnResult {
  const mapping: ColumnMappingConfig = {};
  const lowerHeaders = headers.map(h => ({ original: h, normalized: normalizeHeader(h) }));

  // Helper to find match
  const findMatch = (candidates: string[]) => {
    for (const cand of candidates) {
      const found = lowerHeaders.find(h => h.normalized === cand || h.normalized.includes(cand));
      if (found) return found.original;
    }
    return undefined;
  };

  // 1. Question Text
  mapping.question_text = findMatch(MATCH_PATTERNS.question_text);

  // 2. Question Type
  mapping.question_type = findMatch(MATCH_PATTERNS.question_type);

  // 3. Check for individual Option columns (Option A, Option B, or Choice A, or A, B, C, D)
  const optionCols: string[] = [];
  const letterKeys = ['a', 'b', 'c', 'd', 'e', 'f'];

  // Check Option A, Option B, etc.
  for (const letter of letterKeys) {
    const matched = lowerHeaders.find(h => {
      const norm = h.normalized;
      return (
        norm === `option ${letter}` ||
        norm === `option_${letter}` ||
        norm === `choice ${letter}` ||
        norm === `choice_${letter}` ||
        norm === `lựa chọn ${letter}` ||
        norm === `đáp án ${letter}` ||
        norm === `phương án ${letter}` ||
        norm === letter ||
        norm === `${letter}.`
      );
    });
    if (matched) {
      optionCols.push(matched.original);
    }
  }

  if (optionCols.length >= 2) {
    mapping.option_columns = optionCols;
  } else {
    // Check for single options column
    const singleOptCol = findMatch(MATCH_PATTERNS.options_single);
    if (singleOptCol) {
      mapping.options_single_column = singleOptCol;
    }
  }

  // 4. Correct Answer
  mapping.correct_answer = findMatch(MATCH_PATTERNS.correct_answer);

  // 5. Explanation
  mapping.explanation = findMatch(MATCH_PATTERNS.explanation);

  // 6. Points
  mapping.points = findMatch(MATCH_PATTERNS.points);

  // 7. Difficulty
  mapping.difficulty = findMatch(MATCH_PATTERNS.difficulty);

  // 8. Category
  mapping.category = findMatch(MATCH_PATTERNS.category);

  // 9. Tags
  mapping.tags = findMatch(MATCH_PATTERNS.tags);

  // Determine Missing Database Fields & Recommendations
  const missingDatabaseFields: DetectedColumnResult['missingDatabaseFields'] = [];

  if (!mapping.question_text) {
    missingDatabaseFields.push({
      field: 'question_text',
      label: 'Question Prompt / Text',
      required: true,
      suggestion: 'Required: Select which CSV column contains the question text or problem statement.'
    });
  }

  if (!mapping.option_columns && !mapping.options_single_column) {
    missingDatabaseFields.push({
      field: 'options',
      label: 'Answer Choices (Options)',
      required: true,
      suggestion: 'Required for multiple choice: Select columns for choices (A, B, C, D) or a delimited column.'
    });
  }

  if (!mapping.correct_answer) {
    missingDatabaseFields.push({
      field: 'correct_answer',
      label: 'Correct Answer Key',
      required: true,
      suggestion: 'Select which column holds the correct answer (accepts letters A, B, C or answer text).'
    });
  }

  if (!mapping.question_type) {
    missingDatabaseFields.push({
      field: 'question_type',
      label: 'Question Type',
      required: false,
      suggestion: 'Not in CSV: We will auto-infer this! If 1 answer matches options, we assign "Single Choice". You can also select a default type.'
    });
  }

  if (!mapping.points) {
    missingDatabaseFields.push({
      field: 'points',
      label: 'Points / Score Weight',
      required: false,
      suggestion: 'Not in CSV: Will default to 1 point per question.'
    });
  }

  if (!mapping.difficulty) {
    missingDatabaseFields.push({
      field: 'difficulty',
      label: 'Difficulty Level',
      required: false,
      suggestion: 'Not in CSV: Will default to "Medium" (or you can set Easy/Hard).'
    });
  }

  if (!mapping.category) {
    missingDatabaseFields.push({
      field: 'category',
      label: 'Category / Subject',
      required: false,
      suggestion: 'Not in CSV: Will inherit the active test category.'
    });
  }

  if (!mapping.explanation) {
    missingDatabaseFields.push({
      field: 'explanation',
      label: 'Explanation / Solution',
      required: false,
      suggestion: 'Not in CSV: Questions will be saved without explanation notes.'
    });
  }

  const detectedFormat: DetectedColumnResult['detectedFormat'] =
    mapping.option_columns && mapping.option_columns.length >= 2
      ? 'multi_option_columns'
      : mapping.options_single_column
      ? 'single_delimited_options'
      : 'unknown';

  return {
    headers,
    mapping,
    missingDatabaseFields,
    sampleRows,
    detectedFormat
  };
}

/**
 * Splits delimited options string into an array
 */
function splitDelimitedOptions(rawText: string): string[] {
  if (!rawText || !rawText.trim()) return [];
  const text = rawText.trim();

  // Check delimiter by priority: \n, |, ;, then comma
  if (text.includes('\n')) {
    return text.split('\n').map(s => s.trim()).filter(Boolean);
  }
  if (text.includes('|')) {
    return text.split('|').map(s => s.trim()).filter(Boolean);
  }
  if (text.includes(';')) {
    return text.split(';').map(s => s.trim()).filter(Boolean);
  }
  // If comma separated, check if choices contain commas or quotes
  return text.split(',').map(s => s.trim()).filter(Boolean);
}

/**
 * Parses all CSV records using the resolved column mapping and missing column strategies.
 */
export function parseAndValidateQuestions(
  records: Record<string, any>[],
  mapping: ColumnMappingConfig,
  strategies: MissingColumnStrategies
): {
  rows: ParsedQuestionRow[];
  totalValid: number;
  totalWarnings: number;
  totalErrors: number;
} {
  const rows: ParsedQuestionRow[] = [];
  let totalValid = 0;
  let totalWarnings = 0;
  let totalErrors = 0;

  for (let i = 0; i < records.length; i++) {
    const raw = records[i];
    const rowNumber = i + 1;
    const issues: string[] = [];
    let hasError = false;

    // 1. Question Text
    const qCol = mapping.question_text;
    const question_text = (qCol && raw[qCol] !== undefined ? String(raw[qCol]) : '').trim();

    if (!question_text) {
      issues.push('Missing question prompt text.');
      hasError = true;
    }

    // 2. Options Extraction
    let options: string[] = [];
    if (mapping.option_columns && mapping.option_columns.length > 0) {
      for (const col of mapping.option_columns) {
        if (raw[col] !== undefined && String(raw[col]).trim()) {
          options.push(String(raw[col]).trim());
        }
      }
    } else if (mapping.options_single_column && raw[mapping.options_single_column]) {
      options = splitDelimitedOptions(String(raw[mapping.options_single_column]));
    }

    // Strip leading "A)", "B.", "1." from options if present
    options = options.map(opt => opt.replace(/^[A-Fa-f0-9][\.\)]\s*/, '').trim());

    // 3. Correct Answer Extraction & Letter Resolution
    const ansCol = mapping.correct_answer;
    const rawAnswer = (ansCol && raw[ansCol] !== undefined ? String(raw[ansCol]) : '').trim();
    let correct_answer: string[] = [];

    if (rawAnswer) {
      // Split if multiple separated by comma or semicolon
      const splitAnswers = rawAnswer.split(/[,;|]/).map(a => a.trim()).filter(Boolean);

      for (const ans of splitAnswers) {
        const cleanAns = ans.replace(/[\.\)]$/, '').trim();
        const upper = cleanAns.toUpperCase();

        // Check if answer is letter reference A, B, C, D...
        const letterIndex = ['A', 'B', 'C', 'D', 'E', 'F'].indexOf(upper);
        const numberIndex = /^[1-6]$/.test(cleanAns) ? parseInt(cleanAns, 10) - 1 : -1;

        if (letterIndex >= 0 && options[letterIndex]) {
          correct_answer.push(options[letterIndex]);
          issues.push(`Answer letter "${upper}" mapped to option "${options[letterIndex]}".`);
        } else if (numberIndex >= 0 && options[numberIndex]) {
          correct_answer.push(options[numberIndex]);
          issues.push(`Answer number "${cleanAns}" mapped to option "${options[numberIndex]}".`);
        } else {
          // Direct text match or substring match
          const directMatch = options.find(o => o.toLowerCase() === cleanAns.toLowerCase());
          if (directMatch) {
            correct_answer.push(directMatch);
          } else {
            // Keep the answer as provided
            correct_answer.push(cleanAns);
            if (options.length > 0) {
              issues.push(`Notice: Answer "${cleanAns}" was not an exact match to any option text.`);
            }
          }
        }
      }
    } else {
      issues.push('No correct answer specified in row.');
      hasError = true;
    }

    // 4. Question Type (Direct or Smart Inferred)
    let question_type = strategies.defaultType || 'single_choice';
    const typeCol = mapping.question_type;
    const rawType = (typeCol && raw[typeCol] !== undefined ? String(raw[typeCol]) : '').trim().toLowerCase();

    if (rawType) {
      if (rawType.includes('single') || rawType === 'sc' || rawType === 'mcq') {
        question_type = 'single_choice';
      } else if (rawType.includes('multiple') || rawType === 'multi' || rawType === 'msq') {
        question_type = 'multiple_choice';
      } else if (rawType.includes('true_false') || rawType.includes('matrix') || rawType.includes('tf')) {
        question_type = 'multiple_true_false';
      } else if (rawType.includes('matching')) {
        question_type = 'matching';
      } else if (rawType.includes('ordering')) {
        question_type = 'ordering';
      } else {
        question_type = rawType;
      }
    } else if (strategies.autoInferType) {
      // Smart Auto-Infer Type!
      if (correct_answer.length > 1) {
        question_type = 'multiple_choice';
        issues.push('Auto-inferred type: Multiple Choice (multiple answers found).');
      } else if (options.length === 2 && options.some(o => /true|false|đúng|sai/i.test(o))) {
        question_type = 'single_choice';
        issues.push('Auto-inferred type: Single Choice (True/False detected).');
      } else if (options.length >= 2) {
        question_type = 'single_choice';
      }
    }

    // Validate options requirement
    if (['single_choice', 'multiple_choice'].includes(question_type)) {
      if (options.length < 2) {
        issues.push(`Insufficient options (found ${options.length}, minimum 2 required).`);
        hasError = true;
      }
    }

    // 5. Points
    const ptsCol = mapping.points;
    let points = strategies.defaultPoints || 1;
    if (ptsCol && raw[ptsCol] !== undefined && !isNaN(Number(raw[ptsCol]))) {
      points = Math.max(1, Number(raw[ptsCol]));
    }

    // 6. Difficulty
    const diffCol = mapping.difficulty;
    let difficulty = strategies.defaultDifficulty || 'medium';
    if (diffCol && raw[diffCol]) {
      const diffStr = String(raw[diffCol]).trim().toLowerCase();
      if (['easy', 'medium', 'hard'].includes(diffStr)) {
        difficulty = diffStr;
      }
    }

    // 7. Explanation
    const expCol = mapping.explanation;
    const explanation = (expCol && raw[expCol] !== undefined ? String(raw[expCol]) : '').trim();

    // 8. Category
    const catCol = mapping.category;
    const category = (catCol && raw[catCol] !== undefined ? String(raw[catCol]) : '').trim() || strategies.defaultCategory || 'General';

    // 9. Tags
    const tagsCol = mapping.tags;
    let tags: string[] = [];
    if (tagsCol && raw[tagsCol]) {
      tags = String(raw[tagsCol]).split(/[,;]/).map(t => t.trim()).filter(Boolean);
    }

    // Status Determination
    let status: ParsedQuestionRow['status'] = 'valid';
    if (hasError) {
      status = 'error';
      totalErrors++;
    } else if (issues.length > 0) {
      status = 'warning';
      totalWarnings++;
    } else {
      totalValid++;
    }

    rows.push({
      rowNumber,
      status,
      question_text,
      question_type,
      options,
      correct_answer,
      explanation,
      points,
      difficulty,
      category,
      tags,
      issues,
      raw
    });
  }

  return {
    rows,
    totalValid,
    totalWarnings,
    totalErrors
  };
}

/**
 * Sample CSV Template generator
 */
export function generateSampleCsv(format: 'multi_choice' | 'compact' = 'multi_choice'): string {
  if (format === 'multi_choice') {
    return [
      'Question,Option A,Option B,Option C,Option D,Correct Answer,Explanation,Points,Difficulty',
      '"What does RAM stand for?","Random Access Memory","Read Always Memory","Rapid Action Module","Real Application Mode","A","RAM stands for Random Access Memory, a form of volatile memory.",1,easy',
      '"Which protocol secures web traffic?","HTTP","FTP","HTTPS","SMTP","HTTPS","HTTPS encrypts data using TLS/SSL.",1,medium',
      '"Which of the following are cloud storage providers?","Google Drive","OneDrive","Dropbox","Local Hard Drive","Google Drive, OneDrive, Dropbox","Cloud storage allows accessing files over the internet.",2,medium'
    ].join('\n');
  }

  return [
    'Prompt,Type,Choices,Answer,Explanation',
    '"Which device is primarily used for input?","single_choice","Monitor | Keyboard | Speaker | Printer","Keyboard","Keyboards input text and commands into a computer."',
    '"Select all operating systems:","multiple_choice","Windows | Python | macOS | Linux","Windows, macOS, Linux","Python is a programming language, not an OS."',
    '"CPU stands for Central Processing Unit:","single_choice","True | False","True","The CPU is the primary component of a computer that executes instructions."'
  ].join('\n');
}
