export type QuestionType =
  | 'matching'
  | 'multiple_true_false'
  | 'multiple_choice'
  | 'single_choice';

export interface BaseQuestion {
  id: string;
  question_text: string;
  explanation?: string;
  category?: string;
  tags?: string[];
  points?: number;
  image_url?: string;
  required?: boolean;
}

export interface MatchingQuestion extends BaseQuestion {
  question_type: 'matching';
  correct_answer?: string[]; // e.g., ["Driver|Một chương trình...", "Boot|Quá trình..."]
  terms?: string[];
  shuffledDefinitions?: string[];
}

export interface MultipleTrueFalseQuestion extends BaseQuestion {
  question_type: 'multiple_true_false';
  options: string[]; // the statements to evaluate
  correct_answer?: string[]; // true/false array, e.g., ["False", "True"]
}

export interface MultipleChoiceQuestion extends BaseQuestion {
  question_type: 'multiple_choice';
  options: string[];
  correct_answer?: string[]; // multiple-select subset
}

export interface SingleChoiceQuestion extends BaseQuestion {
  question_type: 'single_choice';
  options: string[];
  correct_answer?: string[]; // single-select one-element array
}

export type Question =
  | MatchingQuestion
  | MultipleTrueFalseQuestion
  | MultipleChoiceQuestion
  | SingleChoiceQuestion;

/**
 * Strips sensitive answer keys from a question object before sending it to the client.
 * For matching questions, extracts the terms and server-side shuffled definitions.
 */
export function stripAnswerKey(question: Question): Question {
  const { correct_answer, ...rest } = question as any;

  if (question.question_type === 'matching') {
    const rawPairs: string[] = question.correct_answer || (question as any).correctAnswer || [];
    const terms = rawPairs.map((p) => p.split('|')[0].trim());
    const defs = rawPairs.map((p) => p.split('|').slice(1).join('|').trim());

    // Deterministic server-side shuffle based on question ID
    const shuffledDefinitions = [...defs];
    let seed = 0;
    for (let i = 0; i < (question.id || '').length; i++) {
      seed = (seed << 5) - seed + (question.id || '').charCodeAt(i);
    }
    for (let i = shuffledDefinitions.length - 1; i > 0; i--) {
      seed = (seed * 9301 + 49297) % 233280;
      const rnd = seed / 233280;
      const j = Math.floor(rnd * (i + 1));
      [shuffledDefinitions[i], shuffledDefinitions[j]] = [shuffledDefinitions[j], shuffledDefinitions[i]];
    }

    return {
      ...rest,
      terms,
      shuffledDefinitions,
    } as MatchingQuestion;
  }

  return rest as Question;
}
