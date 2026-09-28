import type { Question, HotspotZone, QuestionOption } from './types';

export type QuestionTypeId =
  | 'single_choice'
  | 'multiple_choice'
  | 'multiple_true_false'
  | 'matrix_choice'
  | 'matching'
  | 'ordering'
  | 'hotspot'
  | 'svg_coloring'
  | 'drag_drop_classification';

export interface QuestionTypeMeta {
  id: QuestionTypeId;
  label: string;
  description: string;
  aliases?: string[];
}

export const QUESTION_TYPES: QuestionTypeMeta[] = [
  { id: 'single_choice', label: 'Single Choice', description: 'One correct option among multiple choices' },
  { id: 'multiple_choice', label: 'Multiple Choice', description: 'Multiple correct options selectable' },
  { id: 'multiple_true_false', label: 'Multiple True / False', description: 'Binary evaluation for multiple statements' },
  { id: 'matrix_choice', label: 'Matrix Choice', description: 'Grid matrix choice across statements' },
  { id: 'matching', label: 'Matching', description: 'Pair items from left and right columns' },
  { id: 'ordering', label: 'Ordering', description: 'Arrange items into correct sequence' },
  { id: 'hotspot', label: 'Hotspot', description: 'Clickable interactive regions on an image' },
  {
    id: 'svg_coloring',
    label: 'SVG Target Coloring',
    description: 'Color target vector areas or identify zones',
    aliases: ['coloring', 'target_identification']
  },
  {
    id: 'drag_drop_classification',
    label: 'Drag & Drop Classification',
    description: 'Sort items into 2+ category zones'
  }
];

export function normalizeQuestionType(rawType?: string | null): QuestionTypeId {
  const t = (rawType || '').toLowerCase().trim();
  if (t === 'coloring' || t === 'target_identification' || t === 'svg_coloring') {
    return 'svg_coloring';
  }
  if (t === 'drag_drop_classification' || t === 'classification') {
    return 'drag_drop_classification';
  }
  if (t === 'multiple_true_false') return 'multiple_true_false';
  if (t === 'matrix_choice') return 'matrix_choice';
  if (t === 'multiple_choice') return 'multiple_choice';
  if (t === 'matching') return 'matching';
  if (t === 'ordering') return 'ordering';
  if (t === 'hotspot') return 'hotspot';
  return 'single_choice';
}

// Order-independent set equality for arrays of strings
export function isSetEqual(arr1: unknown[], arr2: unknown[]): boolean {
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
export function isArrayEqual(arr1: unknown[], arr2: unknown[]): boolean {
  if (!Array.isArray(arr1) || !Array.isArray(arr2)) return false;
  if (arr1.length !== arr2.length) return false;
  return arr1.every((val, idx) => String(val).trim() === String(arr2[idx]).trim());
}

export function evaluateSvgColoringAnswer(submitted: unknown, question?: Question | any): boolean {
  if (!submitted) return false;

  let submittedColors: Record<string, string> = {};
  let coloredPathIds: string[] = [];
  let coloredTargets: string[] = [];
  let coloredDistractors: string[] = [];

  if (Array.isArray(submitted)) {
    coloredPathIds = submitted.map(v => String(v).trim());
    coloredPathIds.forEach(id => {
      submittedColors[id] = '#6366F1';
    });
  } else if (typeof submitted === 'object' && submitted !== null) {
    const obj = submitted as any;
    if (obj.pathColors && typeof obj.pathColors === 'object') {
      Object.entries(obj.pathColors).forEach(([id, col]) => {
        const c = String(col || '').trim();
        if (c && c.toLowerCase() !== '#ffffff' && c.toLowerCase() !== 'white' && c.toLowerCase() !== 'transparent') {
          submittedColors[id] = c;
        }
      });
    } else {
      Object.entries(obj).forEach(([key, val]) => {
        if (key !== 'coloredPathIds' && key !== 'coloredTargets' && key !== 'coloredDistractors' && typeof val === 'string') {
          const c = String(val || '').trim();
          if (c && c.toLowerCase() !== '#ffffff' && c.toLowerCase() !== 'white' && c.toLowerCase() !== 'transparent') {
            submittedColors[key] = c;
          }
        }
      });
    }

    if (Array.isArray(obj.coloredPathIds)) {
      coloredPathIds = obj.coloredPathIds.map((v: any) => String(v).trim());
    } else {
      coloredPathIds = Object.keys(submittedColors);
    }
    if (Array.isArray(obj.coloredTargets)) {
      coloredTargets = obj.coloredTargets.map((v: any) => String(v).trim());
    }
    if (Array.isArray(obj.coloredDistractors)) {
      coloredDistractors = obj.coloredDistractors.map((v: any) => String(v).trim());
    }
  }

  const zones: any[] = question?.zones || [];

  // 1. If zones are configured with correctColor
  const zonesWithCorrectColor = zones.filter(z => z.correctColor && String(z.correctColor).trim());
  if (zonesWithCorrectColor.length > 0) {
    for (const z of zonesWithCorrectColor) {
      const targetColor = String(z.correctColor || '').toLowerCase().trim();
      const submittedColor = String(submittedColors[z.id] || '').toLowerCase().trim();
      if (!submittedColor || submittedColor !== targetColor) {
        return false;
      }
    }

    for (const [coloredId, col] of Object.entries(submittedColors)) {
      const matchedZone = zones.find(z => z.id === coloredId);
      if (!matchedZone) {
        return false;
      }
      if (matchedZone.correctColor) {
        if (String(col).toLowerCase().trim() !== String(matchedZone.correctColor).toLowerCase().trim()) {
          return false;
        }
      } else if (matchedZone.isCorrect === false) {
        return false;
      }
    }

    return true;
  }

  // 2. If question has custom interactive zones with isCorrect boolean flags
  if (zones.length > 0) {
    const correctZoneIds = zones.filter(z => z.isCorrect).map(z => z.id);
    const incorrectZoneIds = zones.filter(z => z.isCorrect === false).map(z => z.id);

    if (correctZoneIds.length > 0) {
      const hasAllCorrect = correctZoneIds.every(id => coloredPathIds.includes(id));
      const hasIncorrectColored = incorrectZoneIds.some(id => coloredPathIds.includes(id));
      return hasAllCorrect && !hasIncorrectColored;
    }
    return coloredPathIds.length > 0;
  }

  // 3. Fallback for vector AI Robot illustration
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

export function evaluateDragDropClassification(submitted: unknown, question?: Question | any): boolean {
  if (!submitted || typeof submitted !== 'object' || Array.isArray(submitted)) {
    return false;
  }

  const items = Array.isArray(question?.classification_items) ? question.classification_items : [];
  if (items.length === 0) {
    return false;
  }

  const itemToZoneMap: Record<string, string> = {};
  const record = submitted as Record<string, unknown>;

  for (const [zoneId, zoneItems] of Object.entries(record)) {
    if (Array.isArray(zoneItems)) {
      for (const rawItemId of zoneItems) {
        if (rawItemId !== null && rawItemId !== undefined) {
          const itemIdStr = String(rawItemId).trim();
          if (itemToZoneMap[itemIdStr] !== undefined) {
            // An item placed in more than one zone is invalid
            return false;
          }
          itemToZoneMap[itemIdStr] = String(zoneId).trim();
        }
      }
    }
  }

  return items.every((it: any) => {
    if (!it || it.id === undefined || it.id === null) return false;
    const assignedZone = itemToZoneMap[String(it.id).trim()];
    if (!assignedZone) return false;
    return assignedZone === String(it.correct_zone || '').trim();
  });
}

export function extractQuestionCorrectAnswer(question: any): any {
  const norm = normalizeQuestionType(question?.question_type || question?.type);

  if (norm === 'drag_drop_classification') {
    const items = Array.isArray(question?.classification_items) ? question.classification_items : [];
    return items.map((it: any) => ({
      itemId: it.id,
      correctZone: it.correct_zone
    }));
  }

  if (norm === 'hotspot') {
    const zones = question?.zones || [];
    return zones.filter((z: any) => z.isCorrect).map((z: any) => z.id);
  }

  if (norm === 'svg_coloring') {
    const zones = question?.zones || [];
    const zonesWithColor = zones.filter((z: any) => z.correctColor && String(z.correctColor).trim());
    if (zonesWithColor.length > 0) {
      return zonesWithColor.map((z: any) => ({
        zoneId: z.id,
        label: z.label || z.id,
        correctColor: z.correctColor
      }));
    }
    if (zones.length > 0) {
      return zones.filter((z: any) => z.isCorrect).map((z: any) => z.id);
    }
    return ['target-robot (AI Robot colored, Distractors untouched)'];
  }

  return question?.correct_answer || [];
}

export function evaluateQuestionAnswer(question: any, submitted: unknown): boolean {
  if (submitted === undefined || submitted === null) {
    return false;
  }

  const norm = normalizeQuestionType(question?.question_type || question?.type);
  const correctAns = extractQuestionCorrectAnswer(question);

  switch (norm) {
    case 'single_choice':
      return (
        Array.isArray(submitted) &&
        Array.isArray(correctAns) &&
        submitted.length > 0 &&
        String(submitted[0]).trim() === String(correctAns[0]).trim()
      );

    case 'multiple_choice':
    case 'matching':
    case 'hotspot':
      return isSetEqual(submitted as unknown[], correctAns as unknown[]);

    case 'multiple_true_false':
    case 'matrix_choice': {
      const statements: string[] = Array.isArray(question?.statements) ? question.statements : [];
      const correctList: any[] = Array.isArray(correctAns) ? correctAns : [];

      // If submitted is Record<statementText, string>
      if (typeof submitted === 'object' && submitted !== null && !Array.isArray(submitted)) {
        const subObj = submitted as Record<string, any>;
        if (statements.length > 0 && correctList.length > 0) {
          return statements.every((stmt, idx) => {
            const userVal = String(subObj[stmt] ?? subObj[String(stmt).trim()] ?? '').trim().toLowerCase();
            const targetVal = String(correctList[idx] ?? '').trim().toLowerCase();
            return userVal !== '' && userVal === targetVal;
          });
        }
      }

      // If submitted is array of statement|value pairs, e.g. ["Statement 1|True", "Statement 2|False"]
      if (
        Array.isArray(submitted) &&
        submitted.length > 0 &&
        typeof submitted[0] === 'string' &&
        submitted[0].includes('|')
      ) {
        const subMap = new Map<string, string>();
        submitted.forEach(item => {
          const [s, ...rest] = String(item).split('|');
          subMap.set(s.trim().toLowerCase(), rest.join('|').trim().toLowerCase());
        });
        if (statements.length > 0 && correctList.length > 0) {
          return statements.every((stmt, idx) => {
            const userVal = subMap.get(String(stmt).trim().toLowerCase()) ?? '';
            const targetVal = String(correctList[idx] ?? '').trim().toLowerCase();
            return userVal !== '' && userVal === targetVal;
          });
        }
      }

      // Fallback: array index-based comparison
      return isArrayEqual(submitted as unknown[], correctAns as unknown[]);
    }

    case 'ordering':
      return isArrayEqual(submitted as unknown[], correctAns as unknown[]);

    case 'svg_coloring':
      return evaluateSvgColoringAnswer(submitted, question);

    case 'drag_drop_classification':
      return evaluateDragDropClassification(submitted, question);

    default:
      return false;
  }
}

export function getDefaultQuestionFormByType(type: string, prevForm?: any) {
  const norm = normalizeQuestionType(type);
  let rawOpts: any[] = Array.isArray(prevForm?.options) ? [...prevForm.options] : [];
  let opts: QuestionOption[] = rawOpts.map((opt: any) => {
    if (typeof opt === 'string') return { text: opt, pinned: false };
    return { id: opt?.id, text: opt?.text ?? '', pinned: Boolean(opt?.pinned) };
  });
  let correct = Array.isArray(prevForm?.correct_answer) ? [...prevForm.correct_answer] : [];
  let statements = Array.isArray(prevForm?.statements) ? [...prevForm.statements] : [];
  let pairs = Array.isArray(prevForm?.matching_pairs) ? [...prevForm.matching_pairs] : [];
  let zones: HotspotZone[] = Array.isArray(prevForm?.zones) ? [...prevForm.zones] : [];
  let classificationZones = Array.isArray(prevForm?.classification_zones) ? [...prevForm.classification_zones] : [];
  let classificationItems = Array.isArray(prevForm?.classification_items) ? [...prevForm.classification_items] : [];

  switch (norm) {
    case 'single_choice':
      if (opts.length < 2) {
        opts = [
          { text: 'Option 1', pinned: false },
          { text: 'Option 2', pinned: false },
          { text: 'Option 3', pinned: false },
          { text: 'Option 4', pinned: false }
        ];
      }
      correct = [opts[0].text];
      break;
    case 'multiple_choice':
      if (opts.length < 2) {
        opts = [
          { text: 'Option 1', pinned: false },
          { text: 'Option 2', pinned: false },
          { text: 'Option 3', pinned: false },
          { text: 'Option 4', pinned: false }
        ];
      }
      if (correct.length === 0) correct = [opts[0].text];
      break;
    case 'multiple_true_false':
      if (statements.length === 0) statements = ['Statement 1', 'Statement 2'];
      correct = statements.map(() => 'true');
      break;
    case 'matrix_choice':
      if (statements.length === 0) statements = ['Statement 1', 'Statement 2'];
      if (opts.length < 2 || !opts[0]?.text || !opts[1]?.text) {
        opts = [
          { text: 'Đúng', pinned: false },
          { text: 'Sai', pinned: false }
        ];
      }
      correct = statements.map(() => opts[0].text || 'Đúng');
      break;
    case 'matching':
      if (pairs.length === 0) {
        pairs = [
          { sideA: 'Item 1', sideB: 'Match 1' },
          { sideA: 'Item 2', sideB: 'Match 2' }
        ];
      }
      break;
    case 'ordering':
      if (opts.length < 2) {
        opts = [
          { text: 'Step 1', pinned: false },
          { text: 'Step 2', pinned: false },
          { text: 'Step 3', pinned: false }
        ];
      }
      correct = opts.map(o => o.text);
      break;
    case 'hotspot':
      if (zones.length === 0) {
        zones = [
          {
            id: `zone_${Date.now()}`,
            label: 'Target 1',
            x: 15,
            y: 15,
            width: 30,
            height: 20,
            isCorrect: true
          }
        ];
      }
      break;
    case 'drag_drop_classification':
      if (classificationZones.length === 0) {
        classificationZones = [
          { id: 'zone_a', label: 'Zone A' },
          { id: 'zone_b', label: 'Zone B' }
        ];
      }
      if (classificationItems.length === 0) {
        classificationItems = [
          { id: 'item_1', text: 'Item 1', correct_zone: classificationZones[0]?.id || 'zone_a' },
          { id: 'item_2', text: 'Item 2', correct_zone: classificationZones[1]?.id || 'zone_b' },
          { id: 'item_3', text: 'Item 3', correct_zone: classificationZones[0]?.id || 'zone_a' },
          { id: 'item_4', text: 'Item 4', correct_zone: classificationZones[1]?.id || 'zone_b' }
        ];
      }
      break;
    case 'svg_coloring':
      break;
  }

  return {
    ...(prevForm || {}),
    question_type: norm,
    options: opts,
    correct_answer: correct,
    statements,
    matching_pairs: pairs,
    zones,
    classification_zones: classificationZones,
    classification_items: classificationItems
  };
}

/**
 * Checks whether an answer is fully and completely provided for a given question type.
 * Used to guard answer checking in Train and Perfect modes.
 */
export function isAnswerComplete(question?: Question | any, answer?: unknown): boolean {
  if (!question || answer === undefined || answer === null) return false;

  const normType = normalizeQuestionType(question.question_type);

  switch (normType) {
    case 'single_choice': {
      if (Array.isArray(answer)) {
        return answer.length > 0 && answer[0] !== null && answer[0] !== undefined && String(answer[0]).trim() !== '';
      }
      return typeof answer === 'string' && answer.trim() !== '';
    }

    case 'multiple_choice': {
      if (!Array.isArray(answer)) return false;
      return answer.filter(v => v !== null && v !== undefined && String(v).trim() !== '').length >= 1;
    }

    case 'multiple_true_false':
    case 'matrix_choice': {
      const statements = Array.isArray(question.statements) ? question.statements : [];
      if (statements.length === 0) return false;

      if (typeof answer === 'object' && answer !== null && !Array.isArray(answer)) {
        const obj = answer as Record<string, any>;
        return statements.every((stmt: any) => {
          const val = obj[stmt] ?? obj[String(stmt).trim()];
          return val !== null && val !== undefined && String(val).trim() !== '';
        });
      }

      if (Array.isArray(answer)) {
        if (answer.length > 0 && typeof answer[0] === 'string' && answer[0].includes('|')) {
          const subMap = new Map<string, string>();
          answer.forEach(item => {
            const [s, ...rest] = String(item).split('|');
            subMap.set(s.trim().toLowerCase(), rest.join('|').trim());
          });
          return statements.every((stmt: any) => {
            const v = subMap.get(String(stmt).trim().toLowerCase());
            return v !== null && v !== undefined && String(v).trim() !== '';
          });
        }
        return (
          answer.length >= statements.length &&
          statements.every((_: any, idx: number) => {
            const val = answer[idx];
            return val !== null && val !== undefined && String(val).trim() !== '';
          })
        );
      }
      return false;
    }

    case 'matching': {
      const terms: string[] = Array.isArray(question.terms)
        ? question.terms
        : Array.isArray(question.matching_pairs)
        ? question.matching_pairs.map((p: any) => p.term || p[0]).filter(Boolean)
        : [];

      const pairedTerms = new Set<string>();
      if (Array.isArray(answer)) {
        answer.forEach(p => {
          const parts = String(p).split('|');
          if (parts.length >= 2 && parts[0].trim() && parts.slice(1).join('|').trim()) {
            pairedTerms.add(parts[0].trim());
          }
        });
      }

      if (terms.length > 0) {
        return terms.length <= pairedTerms.size && terms.every(t => pairedTerms.has(String(t).trim()));
      }
      return Array.isArray(answer) && answer.length > 0 && pairedTerms.size === answer.length;
    }

    case 'drag_drop_classification': {
      const items: any[] = Array.isArray(question.classification_items) ? question.classification_items : [];
      const placedIds = new Set<string>();

      if (answer && typeof answer === 'object') {
        if (Array.isArray(answer)) {
          answer.forEach(it => {
            if (typeof it === 'string' && it.includes('->')) {
              const [itemId, zoneId] = it.split('->');
              if (itemId.trim() && zoneId.trim()) placedIds.add(itemId.trim());
            } else if (it !== null && it !== undefined) {
              placedIds.add(String(it).trim());
            }
          });
        } else {
          // Record<zoneId, string[]> or Record<itemId, zoneId>
          const obj = answer as Record<string, any>;
          const values = Object.values(obj);
          const hasArrayValues = values.some(v => Array.isArray(v));

          if (hasArrayValues) {
            // Record<zoneId, string[]>
            values.forEach(val => {
              if (Array.isArray(val)) {
                val.forEach(id => {
                  if (id !== null && id !== undefined && String(id).trim() !== '') {
                    placedIds.add(String(id).trim());
                  }
                });
              }
            });
          } else {
            // Record<itemId, zoneId>
            Object.entries(obj).forEach(([itemId, zoneId]) => {
              if (
                zoneId !== null &&
                zoneId !== undefined &&
                String(zoneId).trim() !== '' &&
                String(zoneId).trim() !== 'null' &&
                String(zoneId).trim() !== 'undefined'
              ) {
                placedIds.add(String(itemId).trim());
              }
            });
          }
        }
      }

      if (items.length > 0) {
        return items.length <= placedIds.size && items.every(it => placedIds.has(String(it.id || it).trim()));
      }
      return placedIds.size > 0;
    }

    case 'ordering': {
      if (!Array.isArray(answer)) return false;
      const opts = Array.isArray(question.options) ? question.options : [];
      if (opts.length > 0) {
        return answer.length === opts.length && answer.every(v => v !== null && v !== undefined && String(v).trim() !== '');
      }
      return answer.length > 0;
    }

    case 'hotspot': {
      if (!Array.isArray(answer)) return false;
      return answer.length >= 1;
    }

    case 'svg_coloring': {
      if (Array.isArray(answer)) {
        return answer.filter(v => v !== null && v !== undefined && String(v).trim() !== '').length >= 1;
      }
      if (answer && typeof answer === 'object') {
        const obj = answer as any;
        if (obj.pathColors && typeof obj.pathColors === 'object') {
          return Object.values(obj.pathColors).some(col => {
            const c = String(col || '').trim().toLowerCase();
            return c && c !== '#ffffff' && c !== 'white' && c !== 'transparent';
          });
        }
        if (Array.isArray(obj.coloredPathIds)) {
          return obj.coloredPathIds.length >= 1;
        }
      }
      return false;
    }

    default: {
      if (Array.isArray(answer)) return answer.length > 0;
      if (typeof answer === 'string') return answer.trim() !== '';
      if (typeof answer === 'object') return Object.keys(answer).length > 0;
      return true;
    }
  }
}

