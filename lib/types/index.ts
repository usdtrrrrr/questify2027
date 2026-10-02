export type QuestionType =
  | 'matching'
  | 'multiple_true_false'
  | 'matrix_choice'
  | 'multiple_choice'
  | 'single_choice'
  | 'ordering'
  | 'hotspot'
  | 'svg_coloring'
  | 'coloring'
  | 'target_identification'
  | 'drag_drop_classification';

export interface BaseQuestion {
  id: string;
  testId?: string;
  question_text: string;
  explanation?: string;
  category?: string;
  tags?: string[];
  points?: number;
  image_url?: string;
  required?: boolean;
  createdBy?: string;
  isSharedToBank?: boolean;
  correctAnswerHash?: string;
}

export interface HotspotZone {
  id: string;
  label: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  seedX?: number;
  seedY?: number;
  isCorrect?: boolean;
  correctColor?: string;
}

export interface SvgTargetGroup {
  id: string; // e.g. "target-robot"
  label: string; // e.g. "AI Robot"
  isTarget: boolean; // true for target, false for distractor
}

export interface SvgColoringQuestion extends BaseQuestion {
  question_type: 'svg_coloring' | 'coloring' | 'target_identification';
  targets?: string[];
  distractors?: string[];
  target_groups?: SvgTargetGroup[];
  svg_content?: string;
  zones?: HotspotZone[];
  correct_answer?: string[];
}

export interface QuestionOption {
  id?: string;
  text: string;
  pinned?: boolean;
}

export interface AnswerEditorData {
  question_type: string;
  image_url?: string;
  options: QuestionOption[];
  correct_answer: string[];
  statements: string[];
  matching_pairs: { sideA: string; sideB: string }[];
  zones: HotspotZone[];
  targets?: string[];
  distractors?: string[];
  classification_zones?: { id: string; label: string }[];
  classification_items?: { id: string; text: string; correct_zone: string }[];
}

export interface HotspotQuestion extends BaseQuestion {
  question_type: 'hotspot';
  zones: HotspotZone[];
}

export interface MatchingQuestion extends BaseQuestion {
  question_type: 'matching';
  correct_answer?: string[]; // e.g., ["Driver|Một chương trình...", "Boot|Quá trình..."]
  terms?: string[];
  shuffledDefinitions?: string[];
}

export interface MultipleTrueFalseQuestion extends BaseQuestion {
  question_type: 'multiple_true_false' | 'matrix_choice';
  statements: string[]; // the statements to evaluate
  options: string[]; // the toggle labels, e.g., ["True", "False"] or ["Đúng", "Sai"]
  correct_answer?: string[]; // true/false array matching statements
}

export interface MultipleChoiceQuestion extends BaseQuestion {
  question_type: 'multiple_choice';
  options: (string | QuestionOption)[];
  correct_answer?: string[]; // multiple-select subset
}

export interface SingleChoiceQuestion extends BaseQuestion {
  question_type: 'single_choice';
  options: (string | QuestionOption)[];
  correct_answer?: string[]; // single-select one-element array
}

export interface OrderingQuestion extends BaseQuestion {
  question_type: 'ordering';
  options: string[];
  correct_answer?: string[];
}

export interface DragDropClassificationQuestion extends BaseQuestion {
  question_type: 'drag_drop_classification';
  classification_zones: { id: string; label: string }[];
  classification_items: { id: string; text: string; correct_zone: string }[];
}

export type Question =
  | MatchingQuestion
  | MultipleTrueFalseQuestion
  | MultipleChoiceQuestion
  | SingleChoiceQuestion
  | OrderingQuestion
  | HotspotQuestion
  | SvgColoringQuestion
  | DragDropClassificationQuestion;

import { extractQuestionCorrectAnswer } from '../question-types';
import { computeAnswerHash } from '../answer-hash';

export function stripAnswerKey(question: Question): Question {
  // Extract raw correct answer and generate deterministic hash before stripping sensitive data
  let rawCorrect = extractQuestionCorrectAnswer(question);
  if (
    (question.question_type === 'multiple_true_false' || question.question_type === 'matrix_choice') &&
    Array.isArray(question.statements) &&
    Array.isArray(rawCorrect)
  ) {
    const stmtMap: Record<string, string> = {};
    const correctArr = rawCorrect as unknown[];
    question.statements.forEach((s, idx) => {
      stmtMap[String(s).trim()] = String(correctArr[idx] ?? '').trim();
    });
    rawCorrect = stmtMap;
  }
  const correctAnswerHash = computeAnswerHash(question.question_type, rawCorrect);

  // Strip answer keys and pre-evaluation explanation so student cannot peek at solutions
  const { correct_answer, correctAnswer, explanation, ...rest } = question as any;

  if (question.question_type === 'matching') {
    const rawPairs: string[] = (question.correct_answer || (question as any).correctAnswer || [])
      .filter((p: any) => typeof p === 'string' && p.includes('|'));
    
    const validPairs = rawPairs
      .map((p) => {
        const parts = p.split('|');
        return {
          term: (parts[0] || '').trim(),
          def: parts.slice(1).join('|').trim()
        };
      })
      .filter((p) => p.term.length > 0 && p.def.length > 0);

    const terms = validPairs.map((p) => p.term);
    const defs = validPairs.map((p) => p.def);

    // Deterministic server-side shuffle based on question ID
    let seed = 0;
    for (let i = 0; i < (question.id || '').length; i++) {
      seed = ((seed << 5) - seed + (question.id || '').charCodeAt(i)) >>> 0;
    }
    const shuffledDefinitions = [...defs];
    for (let i = shuffledDefinitions.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 9301) + 49297) >>> 0;
      const rnd = (seed % 233280) / 233280;
      const j = Math.floor(rnd * (i + 1));
      [shuffledDefinitions[i], shuffledDefinitions[j]] = [shuffledDefinitions[j], shuffledDefinitions[i]];
    }

    return {
      ...rest,
      correctAnswerHash,
      terms,
      shuffledDefinitions: shuffledDefinitions.filter((d): d is string => typeof d === 'string' && d.trim().length > 0),
    } as MatchingQuestion;
  }

  if (question.question_type === 'ordering') {
    const rawOptions = (question.options || []).filter((opt: any) => typeof opt === 'string' && opt.trim().length > 0);
    const shuffledOptions = [...rawOptions];
    let seed = 0;
    for (let i = 0; i < (question.id || '').length; i++) {
      seed = ((seed << 5) - seed + (question.id || '').charCodeAt(i)) >>> 0;
    }
    for (let i = shuffledOptions.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 9301) + 49297) >>> 0;
      const rnd = (seed % 233280) / 233280;
      const j = Math.floor(rnd * (i + 1));
      [shuffledOptions[i], shuffledOptions[j]] = [shuffledOptions[j], shuffledOptions[i]];
    }

    return {
      ...rest,
      correctAnswerHash,
      options: shuffledOptions,
    } as OrderingQuestion;
  }

  if (question.question_type === 'hotspot') {
    return {
      ...rest,
      correctAnswerHash,
      zones: question.zones?.map(({ isCorrect, correctColor, ...zone }: any) => zone) || [],
    } as HotspotQuestion;
  }

  if (
    question.question_type === 'svg_coloring' ||
    question.question_type === 'coloring' ||
    question.question_type === 'target_identification'
  ) {
    const { targets, distractors, ...safeRest } = rest;
    return {
      ...safeRest,
      correctAnswerHash,
      zones: question.zones?.map(({ isCorrect, correctColor, ...zone }: any) => zone) || [],
      target_groups: question.target_groups?.map(({ isTarget, ...tg }: any) => tg) || [],
    } as SvgColoringQuestion;
  }

  if (question.question_type === 'drag_drop_classification') {
    return {
      ...rest,
      correctAnswerHash,
      classification_items: question.classification_items?.map(({ correct_zone, ...item }: any) => item) || [],
    } as DragDropClassificationQuestion;
  }

  return {
    ...rest,
    correctAnswerHash,
  } as Question;
}

export * from './settings';
export * from '../answer-hash';
export * from '../shuffle-options';
