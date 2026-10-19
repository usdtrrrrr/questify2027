import {
  Code2,
  FlaskConical,
  Calculator,
  Globe2,
  ShieldCheck,
  Users,
  Palette,
  BookOpen,
  Sparkles,
  Compass,
  Zap,
  type LucideIcon
} from 'lucide-react';

export interface CategoryTheme {
  name: string;
  bg: string;
  badge: string;
  lightBg: string;
  icon: LucideIcon;
  accent: string;
  border: string;
  bgGradient: string;
  iconBg: string;
}

export type QuestLevelKey = 'level1' | 'level2' | 'level3' | 'none';
export type SharedQuestPlayMode = 'train' | 'test' | 'perfect';

export interface QuestLevelTheme {
  key: QuestLevelKey;
  canonicalLabel: string | null;
  topBar: string;
  cardSurface: string;
  cardBorder: string;
  solidChip: string;
  primaryBtn: string;
  secondaryBtn: string;
  divider: string;
}

export function resolveQuestAllowedModes(
  allowedModes?: string[] | null,
  effectiveGuest = false
): { visibleModes: SharedQuestPlayMode[]; primaryMode: SharedQuestPlayMode } {
  if (effectiveGuest) {
    return { visibleModes: ['train'], primaryMode: 'train' };
  }

  const rawModes: string[] =
    Array.isArray(allowedModes) && allowedModes.length > 0
      ? allowedModes
      : ['train', 'test'];

  const orderedAllowedModes: SharedQuestPlayMode[] = (
    ['train', 'perfect', 'test'] as const
  ).filter((m) => rawModes.includes(m));

  const visibleModes: SharedQuestPlayMode[] =
    orderedAllowedModes.length > 0 ? orderedAllowedModes : ['train'];

  const primaryMode: SharedQuestPlayMode = visibleModes.includes('test')
    ? 'test'
    : visibleModes[visibleModes.length - 1];

  return { visibleModes, primaryMode };
}

export const CANONICAL_CATEGORIES = [
  'General',
  'Level 1',
  'Level 2',
  'Level 3',
  'Technology Basics',
  'Digital Citizenship',
  'Content Creation',
  'Communication',
  'Collaboration',
  'Information Management',
  'Safety and Security'
] as const;

export function detectQuestLevelKey(input?: {
  levelLabel?: string | null;
  testCategory?: string | null;
  category?: string | null;
  tags?: string[] | null;
  id?: string | null;
  name?: string | null;
} | string | null): { key: QuestLevelKey; customLabel: string | null } {
  if (!input) {
    return { key: 'none', customLabel: null };
  }

  if (typeof input === 'string') {
    const raw = input.trim();
    const lower = raw.toLowerCase();
    if (/level\s*1|lv\s*1|cơ\s*bản|lop\s*3|lớp\s*3/i.test(lower)) {
      return { key: 'level1', customLabel: 'Level 1' };
    }
    if (/level\s*2|lv\s*2|trung\s*cấp|lop\s*6|lớp\s*6/i.test(lower)) {
      return { key: 'level2', customLabel: 'Level 2' };
    }
    if (/level\s*3|lv\s*3|nâng\s*cao|lop\s*10|lớp\s*10/i.test(lower)) {
      return { key: 'level3', customLabel: 'Level 3' };
    }
    const isOther = !raw || lower === 'other' || lower === 'khác';
    return { key: 'none', customLabel: isOther ? null : raw };
  }

  const candidates: string[] = [];
  if (input.levelLabel) candidates.push(input.levelLabel.trim());
  if (input.testCategory) candidates.push(input.testCategory.trim());
  if (Array.isArray(input.tags)) {
    for (const tag of input.tags) {
      if (typeof tag === 'string' && tag.trim()) {
        candidates.push(tag.trim());
      }
    }
  }
  if (input.id) candidates.push(input.id.trim());
  if (input.name) candidates.push(input.name.trim());

  for (const cand of candidates) {
    if (/level\s*1|lv\s*1|cơ\s*bản|lop\s*3|lớp\s*3/i.test(cand)) {
      return { key: 'level1', customLabel: 'Level 1' };
    }
    if (/level\s*2|lv\s*2|trung\s*cấp|lop\s*6|lớp\s*6/i.test(cand)) {
      return { key: 'level2', customLabel: 'Level 2' };
    }
    if (/level\s*3|lv\s*3|nâng\s*cao|lop\s*10|lớp\s*10/i.test(cand)) {
      return { key: 'level3', customLabel: 'Level 3' };
    }
  }

  const rawLabel = (input.testCategory || input.levelLabel || '').trim();
  const isGenericOther = !rawLabel || /^(other|khác)$/i.test(rawLabel);
  return {
    key: 'none',
    customLabel: isGenericOther ? null : rawLabel
  };
}

/**
 * Shared level card theme helper for QuestCard across "Dành cho bạn" and "Theo cấp độ" tabs.
 * Uses project design tokens from globals.css, dark mode classes, and WCAG AA contrast.
 */
export function getQuestLevelTheme(
  input?: {
    levelLabel?: string | null;
    testCategory?: string | null;
    category?: string | null;
    tags?: string[] | null;
    id?: string | null;
    name?: string | null;
  } | string | null
): QuestLevelTheme {
  const { key, customLabel } = detectQuestLevelKey(input);

  const sharedCardSurface = 'bg-white dark:bg-slate-900';
  const sharedCardBorder =
    'border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700';
  const sharedPrimaryBtn =
    'bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900 shadow-2xs focus-visible:ring-slate-700';
  const sharedSecondaryBtn =
    'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white border-0 focus-visible:ring-slate-500';
  const sharedDivider = 'border-slate-100 dark:border-slate-800/80';

  if (key === 'level1') {
    return {
      key: 'level1',
      canonicalLabel: 'Level 1',
      topBar: 'bg-level-1 dark:bg-emerald-500',
      cardSurface: sharedCardSurface,
      cardBorder: sharedCardBorder,
      solidChip: 'bg-level-1 dark:bg-emerald-600 text-white',
      primaryBtn: sharedPrimaryBtn,
      secondaryBtn: sharedSecondaryBtn,
      divider: sharedDivider
    };
  }

  if (key === 'level2') {
    return {
      key: 'level2',
      canonicalLabel: 'Level 2',
      topBar: 'bg-level-2 dark:bg-blue-500',
      cardSurface: sharedCardSurface,
      cardBorder: sharedCardBorder,
      solidChip: 'bg-level-2 dark:bg-blue-600 text-white',
      primaryBtn: sharedPrimaryBtn,
      secondaryBtn: sharedSecondaryBtn,
      divider: sharedDivider
    };
  }

  if (key === 'level3') {
    return {
      key: 'level3',
      canonicalLabel: 'Level 3',
      topBar: 'bg-level-3 dark:bg-purple-500',
      cardSurface: sharedCardSurface,
      cardBorder: sharedCardBorder,
      solidChip: 'bg-level-3 dark:bg-purple-600 text-white',
      primaryBtn: sharedPrimaryBtn,
      secondaryBtn: sharedSecondaryBtn,
      divider: sharedDivider
    };
  }

  return {
    key: 'none',
    canonicalLabel: customLabel,
    topBar: 'bg-slate-300 dark:bg-slate-700',
    cardSurface: sharedCardSurface,
    cardBorder: sharedCardBorder,
    solidChip: 'bg-slate-500 dark:bg-slate-600 text-white',
    primaryBtn: sharedPrimaryBtn,
    secondaryBtn: sharedSecondaryBtn,
    divider: sharedDivider
  };
}

export function getCategoryTheme(category?: string | null): CategoryTheme {
  const cat = (category || '').toLowerCase().trim();

  // 0. Level 1, Level 2, Level 3 from Database
  if (cat.includes('level 1') || cat === 'lv1' || cat.includes('cơ bản') || cat.includes('lop 3') || cat.includes('lớp 3')) {
    return {
      name: category || 'Level 1',
      bg: 'from-emerald-600 to-teal-700',
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800',
      lightBg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
      icon: Sparkles,
      accent: 'text-emerald-700 dark:text-emerald-300',
      border: 'border-emerald-200 hover:border-emerald-500 dark:border-emerald-800/80',
      bgGradient: 'from-emerald-500/10 via-emerald-500/5 to-transparent',
      iconBg: 'bg-level-1 text-white shadow-emerald-500/30'
    };
  }

  if (cat.includes('level 2') || cat === 'lv2' || cat.includes('trung cấp') || cat.includes('lop 6') || cat.includes('lớp 6')) {
    return {
      name: category || 'Level 2',
      bg: 'from-blue-600 to-indigo-700',
      badge: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-200 dark:border-blue-800',
      lightBg: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300',
      icon: Compass,
      accent: 'text-blue-700 dark:text-blue-300',
      border: 'border-blue-200 hover:border-blue-500 dark:border-blue-800/80',
      bgGradient: 'from-blue-500/10 via-blue-500/5 to-transparent',
      iconBg: 'bg-level-2 text-white shadow-blue-500/30'
    };
  }

  if (cat.includes('level 3') || cat === 'lv3' || cat.includes('nâng cao') || cat.includes('lop 10') || cat.includes('lớp 10')) {
    return {
      name: category || 'Level 3',
      bg: 'from-purple-600 to-violet-700',
      badge: 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/50 dark:text-purple-200 dark:border-purple-800',
      lightBg: 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300',
      icon: Zap,
      accent: 'text-purple-700 dark:text-purple-300',
      border: 'border-purple-200 hover:border-purple-500 dark:border-purple-800/80',
      bgGradient: 'from-purple-500/10 via-purple-500/5 to-transparent',
      iconBg: 'bg-level-3 text-white shadow-purple-500/30'
    };
  }

  if (
    cat.includes('tech') ||
    cat.includes('code') ||
    cat.includes('dev') ||
    cat.includes('computer') ||
    cat.includes('software') ||
    cat.includes('data')
  ) {
    return {
      name: 'Technology Basics',
      bg: 'from-indigo-600 to-blue-700',
      badge: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800',
      lightBg: 'bg-indigo-50 text-indigo-600',
      icon: Code2,
      accent: 'text-indigo-600',
      border: 'border-indigo-100 hover:border-indigo-400',
      bgGradient: 'from-indigo-500/10 via-indigo-500/5 to-transparent',
      iconBg: 'bg-indigo-600 text-white shadow-indigo-500/30'
    };
  }

  if (
    cat.includes('science') ||
    cat.includes('physic') ||
    cat.includes('chem') ||
    cat.includes('bio') ||
    cat.includes('lab') ||
    cat.includes('stem')
  ) {
    return {
      name: 'Science & Discovery',
      bg: 'from-emerald-600 to-teal-700',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
      lightBg: 'bg-emerald-50 text-emerald-600',
      icon: FlaskConical,
      accent: 'text-emerald-600',
      border: 'border-emerald-100 hover:border-emerald-400',
      bgGradient: 'from-emerald-500/10 via-emerald-500/5 to-transparent',
      iconBg: 'bg-emerald-600 text-white shadow-emerald-500/30'
    };
  }

  if (
    cat.includes('math') ||
    cat.includes('stat') ||
    cat.includes('logic') ||
    cat.includes('calc') ||
    cat.includes('algebra') ||
    cat.includes('number')
  ) {
    return {
      name: 'Mathematics & Logic',
      bg: 'from-violet-600 to-purple-700',
      badge: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800',
      lightBg: 'bg-violet-50 text-violet-600',
      icon: Calculator,
      accent: 'text-violet-600',
      border: 'border-violet-100 hover:border-violet-400',
      bgGradient: 'from-violet-500/10 via-violet-500/5 to-transparent',
      iconBg: 'bg-violet-600 text-white shadow-violet-500/30'
    };
  }

  if (
    cat.includes('safety') ||
    cat.includes('security') ||
    cat.includes('cyber') ||
    cat.includes('privacy')
  ) {
    return {
      name: 'Safety & Security',
      bg: 'from-rose-600 to-red-700',
      badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
      lightBg: 'bg-rose-50 text-rose-600',
      icon: ShieldCheck,
      accent: 'text-rose-600',
      border: 'border-rose-100 hover:border-rose-400',
      bgGradient: 'from-rose-500/10 via-rose-500/5 to-transparent',
      iconBg: 'bg-rose-600 text-white shadow-rose-500/30'
    };
  }

  if (
    cat.includes('collab') ||
    cat.includes('communicat') ||
    cat.includes('team') ||
    cat.includes('social')
  ) {
    return {
      name: 'Collaboration & Communication',
      bg: 'from-sky-600 to-cyan-700',
      badge: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
      lightBg: 'bg-sky-50 text-sky-600',
      icon: Users,
      accent: 'text-sky-600',
      border: 'border-sky-100 hover:border-sky-400',
      bgGradient: 'from-sky-500/10 via-sky-500/5 to-transparent',
      iconBg: 'bg-sky-600 text-white shadow-sky-500/30'
    };
  }

  if (
    cat.includes('content') ||
    cat.includes('creation') ||
    cat.includes('media') ||
    cat.includes('design') ||
    cat.includes('art')
  ) {
    return {
      name: 'Content Creation',
      bg: 'from-fuchsia-600 to-pink-700',
      badge: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/50 dark:text-fuchsia-300 dark:border-fuchsia-800',
      lightBg: 'bg-fuchsia-50 text-fuchsia-600',
      icon: Palette,
      accent: 'text-fuchsia-600',
      border: 'border-fuchsia-100 hover:border-fuchsia-400',
      bgGradient: 'from-fuchsia-500/10 via-fuchsia-500/5 to-transparent',
      iconBg: 'bg-fuchsia-600 text-white shadow-fuchsia-500/30'
    };
  }

  if (
    cat.includes('history') ||
    cat.includes('geo') ||
    cat.includes('law') ||
    cat.includes('citizen') ||
    cat.includes('culture')
  ) {
    return {
      name: 'Digital Citizenship & Humanities',
      bg: 'from-amber-600 to-orange-700',
      badge: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
      lightBg: 'bg-amber-50 text-amber-700',
      icon: Globe2,
      accent: 'text-amber-600',
      border: 'border-amber-100 hover:border-amber-400',
      bgGradient: 'from-amber-500/10 via-amber-500/5 to-transparent',
      iconBg: 'bg-amber-600 text-white shadow-amber-500/30'
    };
  }

  return {
    name: category || 'General Knowledge',
    bg: 'from-slate-700 to-slate-800',
    badge: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    lightBg: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    icon: BookOpen,
    accent: 'text-slate-600 dark:text-slate-400',
    border: 'border-slate-200 dark:border-slate-800 hover:border-slate-400',
    bgGradient: 'from-slate-500/10 via-slate-500/5 to-transparent',
    iconBg: 'bg-level-none text-white shadow-slate-500/20'
  };
}
