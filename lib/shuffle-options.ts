import { Question, QuestionOption } from './types';
import { normalizeQuestionType } from './question-types';

/**
 * 32-bit FNV-1a hash to convert seed string to initial 32-bit integer seed
 */
export function stringToSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

/**
 * High-performance deterministic Mulberry32 PRNG generator
 */
export function createPrng(seedString: string): () => number {
  let s = stringToSeed(seedString);
  return function next(): number {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Seeded Fisher-Yates array shuffle using deterministic PRNG
 */
export function seededShuffle<T>(array: T[], seed: string): T[] {
  const result = [...array];
  if (result.length <= 1) return result;
  const rng = createPrng(seed);
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Detects whether option text should be automatically pinned to the bottom.
 * E.g. "Tất cả đáp án trên", "Cả A và B", "All of the above", "None of the above"
 */
export function isAutoPinnedText(text: string): boolean {
  if (!text) return false;
  const trimmed = text.trim().toLowerCase();
  return /^(tất cả (các )?(đáp án|phương án|câu) trên|cả [a-d](,| và) [a-d]|cả hai( đáp án)?|all of the above|none of the above|không có đáp án nào)/i.test(
    trimmed
  );
}

/**
 * Extracts plain string text from string or QuestionOption object
 */
export function getOptionText(opt: string | QuestionOption | any): string {
  if (!opt) return '';
  if (typeof opt === 'object' && opt !== null) {
    return String(opt.text ?? '');
  }
  return String(opt);
}

/**
 * Checks whether an option is pinned (either explicit pinned: true or auto-pinned by content)
 */
export function isPinnedOption(opt: string | QuestionOption | any): boolean {
  if (!opt) return false;
  if (typeof opt === 'object' && opt !== null) {
    if (opt.pinned) return true;
    return isAutoPinnedText(String(opt.text || ''));
  }
  return isAutoPinnedText(String(opt));
}

/**
 * Generates deterministic seed from attemptId, questionId, and optional perfect reset count
 */
export function generateQuestionSeed(
  attemptId: string,
  questionId: string,
  resetCount: number = 0
): string {
  const safeAttempt = attemptId || 'default_attempt';
  const safeQuestion = questionId || 'q';
  return `${safeAttempt}_${safeQuestion}${resetCount > 0 ? `_r${resetCount}` : ''}`;
}

/**
 * Shuffles options, statements, or definitions of a question based on its type.
 * - single_choice / multiple_choice: shuffles unpinned options, keeps pinned options at bottom
 * - multiple_true_false: shuffles statements (row order)
 * - matching: shuffles right column (shuffledDefinitions)
 * - ordering, hotspot, svg_coloring, drag_drop_classification: untouched
 */
export function shuffleQuestionOptions(
  question: Question | any,
  seed: string
): Question | any {
  if (!question) return question;

  const normType = normalizeQuestionType(question.question_type);

  switch (normType) {
    case 'single_choice':
    case 'multiple_choice': {
      const options: any[] = Array.isArray(question.options) ? question.options : [];
      if (options.length <= 1) return question;

      const unpinned: any[] = [];
      const pinned: any[] = [];

      options.forEach(opt => {
        if (isPinnedOption(opt)) {
          pinned.push(opt);
        } else {
          unpinned.push(opt);
        }
      });

      const shuffledUnpinned = seededShuffle(unpinned, `${seed}_opts`);
      return {
        ...question,
        options: [...shuffledUnpinned, ...pinned]
      };
    }

    case 'multiple_true_false': {
      const statements: string[] = Array.isArray(question.statements) ? question.statements : [];
      if (statements.length <= 1) return question;

      const shuffledStatements = seededShuffle(statements, `${seed}_stmts`);
      return {
        ...question,
        statements: shuffledStatements
      };
    }

    case 'matching': {
      const rawDefs: string[] = Array.isArray(question.shuffledDefinitions) && question.shuffledDefinitions.length > 0
        ? question.shuffledDefinitions
        : Array.isArray(question.terms) && Array.isArray(question.correct_answer)
        ? (question.correct_answer as string[]).map((p: string) => p.split('|').slice(1).join('|').trim())
        : [];

      const defs = rawDefs.map(d => String(d || '').trim()).filter(Boolean);
      if (defs.length <= 1) {
        return {
          ...question,
          shuffledDefinitions: defs
        };
      }

      const seededShuffledDefs = seededShuffle(defs, `${seed}_defs`);
      return {
        ...question,
        shuffledDefinitions: seededShuffledDefs
      };
    }

    default:
      // ordering, hotspot, svg_coloring, drag_drop_classification: keep as-is
      return question;
  }
}
