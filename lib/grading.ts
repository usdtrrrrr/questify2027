import { repository } from './repository';
import { Question } from './types';

export interface QuestionResult {
  id: string;
  questionType?: string;
  questionText: string;
  correct: boolean;
  submittedAnswer: unknown;
  correctAnswer: unknown;
  explanation?: string;
  pointsAwarded: number;
  maxPoints: number;
  options?: string[];
  zones?: { id: string; label: string }[];
}

export interface CategoryScore {
  category: string;
  score: number;
  maxScore: number;
}

export interface GradeResult {
  totalScore: number;
  maxPossibleScore: number;
  categoryScores: CategoryScore[];
  questionResults: QuestionResult[];
}

// Order-independent set equality for arrays of strings
function isSetEqual(arr1: unknown[], arr2: unknown[]): boolean {
  if (!Array.isArray(arr1) || !Array.isArray(arr2)) return false;
  if (arr1.length !== arr2.length) return false;
  const set1 = new Set(arr1.map(v => String(v).trim()));
  const set2 = new Set(arr2.map(v => String(v).trim()));
  if (set1.size !== set2.size) return false;
  for (const item of set1) {
    if (!set2.has(item)) return false;
  }
  return true;
}

// Order-dependent exact match for arrays of strings
function isArrayEqual(arr1: unknown[], arr2: unknown[]): boolean {
  if (!Array.isArray(arr1) || !Array.isArray(arr2)) return false;
  if (arr1.length !== arr2.length) return false;
  return arr1.every((val, idx) => String(val).trim() === String(arr2[idx]).trim());
}

export function evaluateSvgColoringAnswer(submitted: unknown, question?: Question | any): boolean {
  if (!submitted) return false;

  let coloredPathIds: string[] = [];
  let coloredTargets: string[] = [];
  let coloredDistractors: string[] = [];

  if (Array.isArray(submitted)) {
    coloredPathIds = submitted.map(v => String(v).trim());
  } else if (typeof submitted === 'object' && submitted !== null) {
    const obj = submitted as any;
    if (Array.isArray(obj.coloredPathIds)) {
      coloredPathIds = obj.coloredPathIds.map((v: any) => String(v).trim());
    }
    if (Array.isArray(obj.coloredTargets)) {
      coloredTargets = obj.coloredTargets.map((v: any) => String(v).trim());
    }
    if (Array.isArray(obj.coloredDistractors)) {
      coloredDistractors = obj.coloredDistractors.map((v: any) => String(v).trim());
    }
    if (obj.pathColors && typeof obj.pathColors === 'object') {
      const activeFromMap = Object.entries(obj.pathColors)
        .filter(([_, color]) => {
          const c = String(color || '').toLowerCase().trim();
          return c && c !== '#ffffff' && c !== 'white' && c !== 'transparent';
        })
        .map(([id]) => id);
      coloredPathIds = Array.from(new Set([...coloredPathIds, ...activeFromMap]));
    }
  }

  // 1. If question has custom interactive zones with isCorrect flags
  const zones: any[] = question?.zones || [];
  if (zones.length > 0) {
    const correctZoneIds = zones.filter(z => z.isCorrect).map(z => z.id);
    const incorrectZoneIds = zones.filter(z => !z.isCorrect).map(z => z.id);

    if (correctZoneIds.length > 0) {
      const hasCorrectColored = correctZoneIds.some(id => coloredPathIds.includes(id));
      const hasIncorrectColored = incorrectZoneIds.some(id => coloredPathIds.includes(id));
      return hasCorrectColored && !hasIncorrectColored;
    }
    return coloredPathIds.length > 0;
  }

  const robotPrefixes = ['target-robot', 'robot-', 'target_robot'];
  const girlPrefixes = ['distractor-girl', 'girl-', 'distractor_girl'];
  const dogPrefixes = ['distractor-dog', 'dog-', 'distractor_dog'];

  const hasRobotColored =
    coloredTargets.includes('target-robot') ||
    coloredPathIds.some(id => robotPrefixes.some(p => id.startsWith(p) || id.includes('robot')));

  const hasGirlColored =
    coloredDistractors.includes('distractor-girl') ||
    coloredPathIds.some(id => girlPrefixes.some(p => id.startsWith(p) || id.includes('girl')));

  const hasDogColored =
    coloredDistractors.includes('distractor-dog') ||
    coloredPathIds.some(id => dogPrefixes.some(p => id.startsWith(p) || id.includes('dog')));

  return hasRobotColored && !hasGirlColored && !hasDogColored;
}

export function gradeSingleQuestion(
  question: Question | any,
  submitted: unknown
): { correct: boolean; correctAnswer: unknown; explanation: string } {
  let correctAns = question.correct_answer || [];
  if (question.question_type === 'hotspot') {
    correctAns = ((question as any).zones || [])
      .filter((z: any) => z.isCorrect)
      .map((z: any) => z.id);
  } else if (
    question.question_type === 'svg_coloring' ||
    question.question_type === 'coloring' ||
    question.question_type === 'target_identification'
  ) {
    const zones = (question as any).zones || [];
    if (zones.length > 0) {
      correctAns = zones.filter((z: any) => z.isCorrect).map((z: any) => z.id);
    } else {
      correctAns = ['target-robot (AI Robot colored, Distractors untouched)'];
    }
  }

  let correct = false;

  if (submitted !== undefined && submitted !== null) {
    switch (question.question_type) {
      case 'single_choice':
        correct = Array.isArray(submitted) && 
                  Array.isArray(correctAns) && 
                  submitted.length > 0 && 
                  String(submitted[0]).trim() === String(correctAns[0]).trim();
        break;
      case 'multiple_choice':
        correct = isSetEqual(submitted as unknown[], correctAns as unknown[]);
        break;
      case 'multiple_true_false':
      case 'matrix_choice':
      case 'ordering':
        correct = isArrayEqual(submitted as unknown[], correctAns as unknown[]);
        break;
      case 'matching':
      case 'hotspot':
        correct = isSetEqual(submitted as unknown[], correctAns as unknown[]);
        break;
      case 'svg_coloring':
      case 'coloring':
      case 'target_identification':
        correct = evaluateSvgColoringAnswer(submitted, question);
        break;
      default:
        correct = false; // Graceful fallback for unsupported types
    }
  }

  return {
    correct,
    correctAnswer: correctAns,
    explanation: question.explanation || ''
  };
}

export async function gradeAnswers(levelId: string, answers: Record<string, unknown>): Promise<GradeResult> {
  // Load full unstripped questions from repository (contains correct_answer)
  const questions = await repository.getQuestionsByLevel(levelId);
  
  if (!questions || questions.length === 0) {
    throw new Error(`No questions found for level: ${levelId}`);
  }
  
  let totalScore = 0;
  let maxPossibleScore = 0;
  const categoryMap = new Map<string, { score: number, max: number }>();
  const questionResults: QuestionResult[] = [];

  for (const question of questions) {
    const submitted = answers[question.id];
    // Cast to access correct_answer, which is hidden from the client type but exists in the DB JSON
    let correctAns = (question as any).correct_answer || [];
    if (question.question_type === 'hotspot') {
      correctAns = ((question as any).zones || [])
        .filter((z: any) => z.isCorrect)
        .map((z: any) => z.id);
    } else if (
      question.question_type === 'svg_coloring' ||
      question.question_type === 'coloring' ||
      question.question_type === 'target_identification'
    ) {
      const zones = (question as any).zones || [];
      if (zones.length > 0) {
        correctAns = zones.filter((z: any) => z.isCorrect).map((z: any) => z.id);
      } else {
        correctAns = ['target-robot (AI Robot colored, Distractors untouched)'];
      }
    }

    const maxPoints = question.points || 10; // Default to 10 points
    
    let correct = false;

    if (submitted !== undefined && submitted !== null) {
      switch (question.question_type) {
        case 'single_choice':
          correct = Array.isArray(submitted) && 
                    Array.isArray(correctAns) && 
                    submitted.length > 0 && 
                    String(submitted[0]).trim() === String(correctAns[0]).trim();
          break;
        case 'multiple_choice':
          correct = isSetEqual(submitted as unknown[], correctAns as unknown[]);
          break;
        case 'multiple_true_false':
        case 'matrix_choice':
        case 'ordering':
          correct = isArrayEqual(submitted as unknown[], correctAns as unknown[]);
          break;
        case 'matching':
        case 'hotspot':
          correct = isSetEqual(submitted as unknown[], correctAns as unknown[]);
          break;
        case 'svg_coloring':
        case 'coloring':
        case 'target_identification':
          correct = evaluateSvgColoringAnswer(submitted, question);
          break;
        default:
          correct = false; // Graceful fallback for unsupported types
      }
    }

    const pointsAwarded = correct ? maxPoints : 0;
    totalScore += pointsAwarded;
    maxPossibleScore += maxPoints;

    const cat = question.category || 'Uncategorized';
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, { score: 0, max: 0 });
    }
    const catStats = categoryMap.get(cat)!;
    catStats.score += pointsAwarded;
    catStats.max += maxPoints;

    questionResults.push({
      id: question.id,
      questionType: question.question_type,
      questionText: question.question_text,
      correct,
      submittedAnswer: submitted || null,
      correctAnswer: correctAns,
      explanation: question.explanation,
      pointsAwarded,
      maxPoints,
      options: (question as any).options,
      zones: question.question_type === 'hotspot'
        ? ((question as any).zones || []).map((z: any) => ({ id: z.id, label: z.label }))
        : undefined,
    });
  }

  const categoryScores: CategoryScore[] = Array.from(categoryMap.entries()).map(([category, stats]) => ({
    category,
    score: stats.score,
    maxScore: stats.max
  }));

  return {
    totalScore,
    maxPossibleScore,
    categoryScores,
    questionResults
  };
}
