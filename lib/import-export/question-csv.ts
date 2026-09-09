// lib/import-export/question-csv.ts — Robust CSV parser and generator for quiz questions
import { Question } from '@/lib/types';
import { validateAndFormatQuestion } from '@/lib/validation/question';

export interface ParsedQuestionItem {
  index: number;
  raw: Record<string, string>;
  parsed?: any;
  isValid: boolean;
  errors: string[];
}

export interface ParseResult {
  total: number;
  validCount: number;
  errorCount: number;
  items: ParsedQuestionItem[];
}

/**
 * Standard CSV line parser that respects RFC 4180 quotes and escapes.
 */
export function parseCSVToRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;
  let i = 0;

  // Normalize line endings
  const text = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  while (i < text.length) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          // Escaped quote
          currentField += '"';
          i += 2;
          continue;
        } else {
          // Closing quote
          inQuotes = false;
          i++;
          continue;
        }
      } else {
        currentField += char;
        i++;
        continue;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
        i++;
        continue;
      } else if (char === ',' || char === '\t') {
        currentRow.push(currentField.trim());
        currentField = '';
        i++;
        continue;
      } else if (char === '\n') {
        currentRow.push(currentField.trim());
        // Only push non-empty rows
        if (currentRow.some(field => field.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
        i++;
        continue;
      } else {
        currentField += char;
        i++;
        continue;
      }
    }
  }

  // Last field/row
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some(field => field.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

/**
 * Parse CSV text into validated Question items
 */
export function parseQuestionsFromCSV(csvText: string, defaultCategory = 'Technology Basics'): ParseResult {
  const rows = parseCSVToRows(csvText);
  if (rows.length === 0) {
    return { total: 0, validCount: 0, errorCount: 0, items: [] };
  }

  // Extract header row
  const headerRow = rows[0].map(h => h.toLowerCase().replace(/[\s_-]+/g, ''));
  const headerMap: Record<string, number> = {};
  headerRow.forEach((col, idx) => {
    headerMap[col] = idx;
  });

  const getCol = (row: string[], ...aliases: string[]): string => {
    for (const alias of aliases) {
      const clean = alias.toLowerCase().replace(/[\s_-]+/g, '');
      if (headerMap[clean] !== undefined && row[headerMap[clean]] !== undefined) {
        return row[headerMap[clean]];
      }
    }
    return '';
  };

  const items: ParsedQuestionItem[] = [];

  // Iterate data rows
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const raw: Record<string, string> = {
      question_text: getCol(row, 'question_text', 'question', 'text', 'prompt'),
      question_type: getCol(row, 'question_type', 'type', 'questiontype'),
      category: getCol(row, 'category', 'topic', 'subject') || defaultCategory,
      points: getCol(row, 'points', 'point', 'score', 'maxpoints') || '1',
      options: getCol(row, 'options', 'choices', 'answers'),
      correct_answer: getCol(row, 'correct_answer', 'correct', 'correctanswer', 'answer'),
      explanation: getCol(row, 'explanation', 'rationale', 'feedback'),
      image_url: getCol(row, 'image_url', 'image', 'imageUrl', 'img'),
      statements: getCol(row, 'statements', 'statementlist'),
      matching_pairs: getCol(row, 'matching_pairs', 'pairs', 'matching'),
      zones: getCol(row, 'zones', 'hotspotzones', 'hotspots')
    };

    const errors: string[] = [];

    // Parse options (split by pipe or semicolon)
    const options = raw.options
      ? raw.options.split(/[|;]/).map(o => o.trim()).filter(Boolean)
      : [];

    // Parse correct answers
    const rawCorrect = raw.correct_answer
      ? raw.correct_answer.split(/[|;]/).map(a => a.trim()).filter(Boolean)
      : [];

    // Parse statements
    const statements = raw.statements
      ? raw.statements.split(/[|;]/).map(s => s.trim()).filter(Boolean)
      : [];

    // Parse matching pairs (format: "SideA:SideB|SideC:SideD")
    let matching_pairs: { sideA: string; sideB: string }[] | undefined = undefined;
    if (raw.matching_pairs) {
      matching_pairs = raw.matching_pairs.split(/[|;]/).map(pair => {
        const [a, ...b] = pair.split(':');
        return { sideA: (a || '').trim(), sideB: (b.join(':') || '').trim() };
      }).filter(p => p.sideA && p.sideB);
    }

    // Parse hotspot zones (format: "Label:x:y:w:h:isCorrect|...")
    let zones: any[] | undefined = undefined;
    if (raw.zones) {
      zones = raw.zones.split(/[|;]/).map((zStr, idx) => {
        const parts = zStr.split(':');
        return {
          id: `zone_${idx + 1}`,
          label: parts[0]?.trim() || `Zone ${idx + 1}`,
          x: parseFloat(parts[1]) || 10,
          y: parseFloat(parts[2]) || 10,
          width: parseFloat(parts[3]) || 20,
          height: parseFloat(parts[4]) || 20,
          seedX: parseFloat(parts[1]) || 10,
          seedY: parseFloat(parts[2]) || 10,
          isCorrect: parts[5] ? parts[5].trim().toLowerCase() === 'true' : idx === 0,
          correctColor: parts[6]?.trim() || undefined
        };
      });
    }

    const typeNormalized = (raw.question_type || 'single_choice').toLowerCase().trim();

    const inputData = {
      question_text: raw.question_text,
      question_type: typeNormalized,
      category: raw.category,
      points: Number(raw.points) || 1,
      explanation: raw.explanation,
      image_url: raw.image_url,
      options,
      correct_answer: rawCorrect,
      statements,
      matching_pairs,
      zones
    };

    const validation = validateAndFormatQuestion(inputData);
    if (validation.error || !validation.payload) {
      errors.push(validation.error || 'Invalid question structure');
    }

    items.push({
      index: r,
      raw,
      parsed: validation.payload,
      isValid: errors.length === 0,
      errors
    });
  }

  const validCount = items.filter(i => i.isValid).length;
  return {
    total: items.length,
    validCount,
    errorCount: items.length - validCount,
    items
  };
}

/**
 * Helper to escape a single cell value for CSV output
 */
function escapeCSVCell(val: unknown): string {
  if (val === null || val === undefined) return '""';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}

/**
 * Generates formatted CSV string from an array of questions
 */
export function exportQuestionsToCSV(questions: Question[] | any[]): string {
  const headers = [
    'question_text',
    'question_type',
    'category',
    'points',
    'options',
    'correct_answer',
    'explanation',
    'image_url',
    'statements',
    'matching_pairs',
    'zones'
  ];

  const rows = questions.map(q => {
    const text = q.question_text || q.text || '';
    const type = q.question_type || q.type || 'single_choice';
    const category = q.category || 'General';
    const points = q.points || 1;
    const explanation = q.explanation || '';
    const imageUrl = q.image_url || '';

    let optionsStr = '';
    if (Array.isArray(q.options)) {
      optionsStr = q.options.join('|');
    }

    let correctStr = '';
    if (Array.isArray(q.correct_answer)) {
      correctStr = q.correct_answer.join('|');
    } else if (q.correct_answer) {
      correctStr = String(q.correct_answer);
    }

    let statementsStr = '';
    if (Array.isArray(q.statements)) {
      statementsStr = q.statements.join('|');
    }

    let matchingPairsStr = '';
    if (type === 'matching') {
      if (Array.isArray(q.matching_pairs)) {
        matchingPairsStr = q.matching_pairs.map((p: any) => `${p.sideA}:${p.sideB}`).join('|');
      } else if (Array.isArray(q.correct_answer)) {
        matchingPairsStr = q.correct_answer.join('|');
      }
    }

    let zonesStr = '';
    if (Array.isArray(q.zones)) {
      zonesStr = q.zones
        .map((z: any) => `${z.label || 'Zone'}:${z.x ?? z.seedX ?? 0}:${z.y ?? z.seedY ?? 0}:${z.width ?? 10}:${z.height ?? 10}:${!!z.isCorrect}:${z.correctColor || ''}`)
        .join('|');
    }

    return [
      escapeCSVCell(text),
      escapeCSVCell(type),
      escapeCSVCell(category),
      escapeCSVCell(points),
      escapeCSVCell(optionsStr),
      escapeCSVCell(correctStr),
      escapeCSVCell(explanation),
      escapeCSVCell(imageUrl),
      escapeCSVCell(statementsStr),
      escapeCSVCell(matchingPairsStr),
      escapeCSVCell(zonesStr)
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

/**
 * Generates an informative, copyable sample CSV template with diverse question types.
 */
export function getSampleCSVTemplate(): string {
  const sampleData: any[] = [
    {
      question_text: 'What does HTTP stand for?',
      question_type: 'single_choice',
      category: 'Computer Science',
      points: 1,
      options: ['HyperText Transfer Protocol', 'High Transmission Text Protocol', 'Hyper Transfer Task Protocol', 'Host Text Transfer Protocol'],
      correct_answer: ['HyperText Transfer Protocol'],
      explanation: 'HTTP is the foundational application protocol used across the World Wide Web.',
      image_url: ''
    },
    {
      question_text: 'Which data structures operate with LIFO (Last In First Out) behavior?',
      question_type: 'single_choice',
      category: 'Algorithms',
      points: 1,
      options: ['Stack', 'Queue', 'Linked List', 'Binary Tree'],
      correct_answer: ['Stack'],
      explanation: 'A Stack processes the most recently pushed element first (LIFO).',
      image_url: ''
    },
    {
      question_text: 'Which protocols belong to the Transport Layer of the TCP/IP model?',
      question_type: 'multiple_choice',
      category: 'Computer Networks',
      points: 2,
      options: ['TCP', 'UDP', 'IP', 'HTTP', 'ICMP'],
      correct_answer: ['TCP', 'UDP'],
      explanation: 'TCP (Transmission Control Protocol) and UDP (User Datagram Protocol) operate at Layer 4.',
      image_url: ''
    },
    {
      question_text: 'Evaluate these statements on Object-Oriented Programming:',
      question_type: 'multiple_true_false',
      category: 'Programming',
      points: 2,
      options: ['True', 'False'],
      statements: ['Encapsulation bundles data and methods within a unit', 'Polymorphism allows objects of different types to respond to the same message', 'Multiple inheritance is supported natively by standard Java classes'],
      correct_answer: ['True', 'True', 'False'],
      explanation: 'Java supports multiple interface implementation but single class inheritance.',
      image_url: ''
    },
    {
      question_text: 'Match each programming language with its core archetype:',
      question_type: 'matching',
      category: 'Programming',
      points: 2,
      correct_answer: ['Python|Scripting & General Purpose', 'Rust|Systems Memory Safety', 'SQL|Relational Database Queries', 'Haskell|Pure Functional'],
      explanation: 'Each language was engineered with specific paradigm priorities.',
      image_url: ''
    },
    {
      question_text: 'Order the chronological execution steps of a CPU instruction cycle:',
      question_type: 'ordering',
      category: 'Computer Hardware',
      points: 2,
      options: ['Fetch instruction from memory', 'Decode the instruction in CU', 'Execute operation in ALU', 'Store result in register or memory'],
      correct_answer: ['Fetch instruction from memory', 'Decode the instruction in CU', 'Execute operation in ALU', 'Store result in register or memory'],
      explanation: 'The classic machine instruction cycle consists of Fetch, Decode, Execute, and Writeback.',
      image_url: ''
    }
  ];

  return exportQuestionsToCSV(sampleData);
}

export function downloadQuestionsAsCSV(questions: any[], filename = 'questions.csv') {
  if (typeof window === 'undefined') return;
  const csvContent = exportQuestionsToCSV(questions);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
