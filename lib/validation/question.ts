import { HotspotZone, QuestionOption } from '@/lib/types';

export interface QuestionValidationInput {
  question_text?: string;
  text?: string;
  category?: string;
  points?: number | string;
  explanation?: string;
  image_url?: string;
  required?: boolean;
  isSharedToBank?: boolean;
  tags?: string[] | string;
  question_type?: string;
  type?: string;
  options?: (string | QuestionOption)[];
  correct_answer?: string[] | string;
  statements?: string[];
  matching_pairs?: { sideA: string; sideB: string }[];
  zones?: HotspotZone[] | any[];
  classification_zones?: any[];
  classification_items?: any[];
}

export interface QuestionValidationResult {
  error?: string;
  payload?: {
    question_text: string;
    text: string;
    category: string;
    points: number;
    explanation: string;
    image_url: string;
    required: boolean;
    isSharedToBank?: boolean;
    tags?: string[];
    question_type: string;
    type: string;
    options: (string | QuestionOption)[];
    correct_answer: string[];
    statements?: string[];
    zones?: HotspotZone[];
    classification_zones?: { id: string; label: string }[];
    classification_items?: { id: string; text: string; correct_zone: string }[];
  };
}

export function validateAndFormatQuestion(data: QuestionValidationInput): QuestionValidationResult {
  const qText = (data.question_text ?? data.text ?? '').trim();
  if (!qText) {
    return { error: 'Question text is required.' };
  }

  const qType = data.question_type || data.type || 'single_choice';

  let formattedTags: string[] = [];
  if (Array.isArray(data.tags)) {
    formattedTags = data.tags
      .map(t => String(t || '').trim())
      .filter(t => t.length > 0);
  } else if (typeof data.tags === 'string' && data.tags.trim()) {
    formattedTags = data.tags
      .split(/[,;\n]/)
      .map(t => t.trim())
      .filter(t => t.length > 0);
  }
  const seenTags = new Set<string>();
  formattedTags = formattedTags.filter(t => {
    const lower = t.toLowerCase();
    if (seenTags.has(lower)) return false;
    seenTags.add(lower);
    return true;
  });

  const payload: any = {
    question_text: qText,
    text: qText,
    category: data.category ? String(data.category).trim() : 'General',
    points: Number(data.points) || 1,
    explanation: data.explanation ? String(data.explanation).trim() : '',
    image_url: data.image_url ? String(data.image_url).trim() : '',
    required: !!data.required,
    isSharedToBank: !!data.isSharedToBank,
    tags: formattedTags,
    question_type: qType,
    type: qType,
    options: [],
    correct_answer: []
  };

  const rawOptions = Array.isArray(data.options) ? data.options : [];
  const rawCorrect = Array.isArray(data.correct_answer)
    ? data.correct_answer
    : (data.correct_answer !== undefined && data.correct_answer !== null ? [String(data.correct_answer)] : []);
  const rawStatements = Array.isArray(data.statements) ? data.statements : [];
  const rawZones = Array.isArray(data.zones) ? data.zones : [];

  if (['single_choice', 'multiple_choice'].includes(qType)) {
    if (rawOptions.length < 2) {
      return { error: 'Please provide at least 2 options.' };
    }

    const normalizedOptions: (string | QuestionOption)[] = [];
    const optionTexts: string[] = [];

    for (const rawOpt of rawOptions) {
      const text = (typeof rawOpt === 'string' ? rawOpt : rawOpt?.text ?? '').trim();
      if (!text) {
        return { error: 'Option text cannot be empty.' };
      }
      optionTexts.push(text);
      if (typeof rawOpt === 'object' && rawOpt !== null && rawOpt.pinned) {
        normalizedOptions.push({
          ...(rawOpt.id ? { id: rawOpt.id } : {}),
          text,
          pinned: true
        });
      } else {
        // Unpinned option: normalize back to plain string to keep backward compatibility with existing DB data
        normalizedOptions.push(text);
      }
    }

    if (rawCorrect.length === 0) {
      return { error: 'Please select at least one correct answer.' };
    }
    const trimmedCorrect = rawCorrect.map(ans => String(ans).trim());
    const invalidAnswers = trimmedCorrect.filter(ans => !optionTexts.includes(ans));
    if (invalidAnswers.length > 0) {
      return { error: 'One or more selected correct answers are not in the options list.' };
    }
    payload.options = normalizedOptions;
    payload.correct_answer = trimmedCorrect;
  } else if (['multiple_true_false', 'matrix_choice'].includes(qType)) {
    if (rawStatements.length === 0) {
      return { error: 'Please provide at least one statement.' };
    }
    if (rawStatements.some(stmt => !String(stmt).trim())) {
      return { error: 'Statement text cannot be empty.' };
    }
    const trimmedStatements = rawStatements.map(stmt => String(stmt).trim());
    payload.statements = trimmedStatements;

    // Pull custom labels from existing data.options if present, falling back to ["True", "False"] (or ["Đúng", "Sai"] for matrix_choice)
    let opt1 = 'True';
    let opt2 = 'False';
    const opt0 = rawOptions[0];
    const opt0Text = (typeof opt0 === 'object' && opt0 !== null ? opt0.text : opt0);
    const opt1Item = rawOptions[1];
    const opt1Text = (typeof opt1Item === 'object' && opt1Item !== null ? opt1Item.text : opt1Item);

    if (rawOptions.length >= 2 && opt0Text && opt1Text && String(opt0Text).trim() && String(opt1Text).trim()) {
      opt1 = String(opt0Text).trim();
      opt2 = String(opt1Text).trim();
    } else if (rawOptions.length === 1 && opt0Text && String(opt0Text).trim()) {
      opt1 = String(opt0Text).trim();
      opt2 = opt1.toLowerCase() === 'đúng' ? 'Sai' : 'False';
    } else if (qType === 'matrix_choice') {
      opt1 = 'Đúng';
      opt2 = 'Sai';
    }
    payload.options = [opt1, opt2];

    payload.correct_answer = trimmedStatements.map((_, i) => {
      const val = rawCorrect[i];
      if (!val) return opt1;
      const strVal = String(val).trim();
      if (
        strVal.toLowerCase() === opt1.toLowerCase() ||
        (opt1.toLowerCase() === 'true' && strVal.toLowerCase() === 'true') ||
        (opt1 === 'Đúng' && (strVal === 'Đúng' || strVal.toLowerCase() === 'true'))
      ) {
        return opt1;
      }
      if (
        strVal.toLowerCase() === opt2.toLowerCase() ||
        (opt2.toLowerCase() === 'false' && strVal.toLowerCase() === 'false') ||
        (opt2 === 'Sai' && (strVal === 'Sai' || strVal.toLowerCase() === 'false'))
      ) {
        return opt2;
      }
      return strVal;
    });
  } else if (qType === 'matching') {
    let pairs: { sideA: string; sideB: string }[] = [];
    if (Array.isArray(data.matching_pairs) && data.matching_pairs.length > 0) {
      pairs = data.matching_pairs.map(p => ({
        sideA: String(p.sideA || '').trim(),
        sideB: String(p.sideB || '').trim()
      }));
    } else if (rawCorrect.length > 0) {
      pairs = rawCorrect.map(str => {
        const parts = String(str).split('|');
        return {
          sideA: (parts[0] || '').trim(),
          sideB: parts.slice(1).join('|').trim()
        };
      });
    }

    if (pairs.length < 2) {
      return { error: 'Matching questions require at least 2 pairs.' };
    }
    if (pairs.some(p => !p.sideA || !p.sideB)) {
      return { error: 'Both sides of each matching pair must be filled out.' };
    }

    payload.options = [];
    payload.correct_answer = pairs.map(p => `${p.sideA}|${p.sideB}`);
  } else if (qType === 'ordering') {
    const items = rawOptions.length > 0 ? rawOptions : rawCorrect;
    if (items.length < 2) {
      return { error: 'Ordering questions require at least 2 items.' };
    }
    const trimmedItems = items.map(item => (typeof item === 'string' ? item : item?.text ?? '').trim());
    if (trimmedItems.some(item => !item)) {
      return { error: 'Ordering items cannot be empty.' };
    }
    payload.options = trimmedItems;
    payload.correct_answer = trimmedItems;
  } else if (qType === 'hotspot') {
    const imgUrl = (data.image_url || '').trim();
    if (!imgUrl) {
      return { error: 'Hotspot questions require an Image URL.' };
    }
    if (rawZones.length === 0) {
      return { error: 'Hotspot questions require at least one target zone.' };
    }
    const hasCorrect = rawZones.some((z: any) => !!z.isCorrect);
    if (!hasCorrect) {
      return { error: 'At least one zone must have isCorrect: true.' };
    }
    payload.zones = rawZones.map((z: any, idx: number) => ({
      id: z.id || `zone_${Date.now()}_${idx}`,
      label: (z.label ? String(z.label) : 'Target Zone').trim() || 'Target Zone',
      x: typeof z.x === 'number' ? z.x : (typeof z.seedX === 'number' ? z.seedX : 0),
      y: typeof z.y === 'number' ? z.y : (typeof z.seedY === 'number' ? z.seedY : 0),
      width: Number(z.width) || 10,
      height: Number(z.height) || 10,
      seedX: typeof z.seedX === 'number' ? z.seedX : (Number(z.x) || 0),
      seedY: typeof z.seedY === 'number' ? z.seedY : (Number(z.y) || 0),
      isCorrect: !!z.isCorrect,
      correctColor: z.correctColor ? String(z.correctColor).trim() : undefined
    }));
    payload.options = [];
    payload.correct_answer = [];
  } else if (['svg_coloring', 'coloring', 'target_identification'].includes(qType)) {
    if (rawZones.length > 0) {
      payload.zones = rawZones.map((z: any, idx: number) => ({
        id: z.id || `zone_${Date.now()}_${idx}`,
        label: (z.label ? String(z.label) : `Section ${idx + 1}`).trim() || `Section ${idx + 1}`,
        seedX: typeof z.seedX === 'number' ? z.seedX : (typeof z.x === 'number' ? z.x : 50),
        seedY: typeof z.seedY === 'number' ? z.seedY : (typeof z.y === 'number' ? z.y : 50),
        x: typeof z.x === 'number' ? z.x : (typeof z.seedX === 'number' ? z.seedX : 50),
        y: typeof z.y === 'number' ? z.y : (typeof z.seedY === 'number' ? z.seedY : 50),
        width: typeof z.width === 'number' ? z.width : 10,
        height: typeof z.height === 'number' ? z.height : 10,
        isCorrect: z.isCorrect !== undefined ? !!z.isCorrect : true,
        correctColor: z.correctColor ? String(z.correctColor).trim() : undefined
      }));
      const zonesWithColor = payload.zones.filter((z: any) => z.correctColor);
      if (zonesWithColor.length > 0) {
        payload.correct_answer = zonesWithColor.map((z: any) => `${z.id}:${z.correctColor}`);
      } else {
        const correctZones = payload.zones.filter((z: any) => z.isCorrect).map((z: any) => z.id);
        payload.correct_answer = correctZones.length > 0 ? correctZones : (rawCorrect.length > 0 ? rawCorrect : ['zone_1']);
      }
    } else {
      payload.targets = ['target-robot'];
      payload.distractors = ['distractor-girl', 'distractor-dog'];
      payload.correct_answer = rawCorrect.length > 0 ? rawCorrect : ['target-robot'];
    }
    payload.options = [];
  } else if (qType === 'drag_drop_classification') {
    const rawClassZones = Array.isArray(data.classification_zones) ? data.classification_zones : [];
    const rawClassItems = Array.isArray(data.classification_items) ? data.classification_items : [];

    if (rawClassZones.length < 2) {
      return { error: 'Classification questions require at least 2 zones.' };
    }
    if (rawClassZones.some((z: any) => !String(z?.label || '').trim())) {
      return { error: 'Zone label cannot be empty.' };
    }
    if (rawClassItems.length < 2) {
      return { error: 'Classification questions require at least 2 items.' };
    }
    if (rawClassItems.some((item: any) => !String(item?.text || '').trim())) {
      return { error: 'Item text cannot be empty.' };
    }

    const trimmedZones = rawClassZones.map((z: any, idx: number) => ({
      id: z.id ? String(z.id).trim() : `zone_${Date.now()}_${idx}`,
      label: String(z.label || '').trim()
    }));

    const zoneIds = new Set(trimmedZones.map(z => z.id));

    const invalidAssignment = rawClassItems.some((item: any) => {
      const cz = item?.correct_zone ? String(item.correct_zone).trim() : '';
      return !cz || !zoneIds.has(cz);
    });

    if (invalidAssignment) {
      return { error: 'Each item must be assigned to a valid zone.' };
    }

    const trimmedItems = rawClassItems.map((item: any, idx: number) => ({
      id: item.id ? String(item.id).trim() : `item_${Date.now()}_${idx}`,
      text: String(item.text || '').trim(),
      correct_zone: String(item.correct_zone).trim()
    }));

    payload.classification_zones = trimmedZones;
    payload.classification_items = trimmedItems;
    payload.options = [];
    payload.correct_answer = [];
  }

  return { payload };
}
