import {
  Code2,
  FlaskConical,
  Calculator,
  Globe2,
  ShieldCheck,
  Users,
  Palette,
  BookOpen,
  GraduationCap,
  Layers,
  Award,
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

export function getCategoryTheme(category?: string | null): CategoryTheme {
  const cat = (category || '').toLowerCase().trim();

  // 0. Level 1, Level 2, Level 3 from Database
  if (cat.includes('level 1') || cat === 'lv1' || cat.includes('cơ bản') || cat.includes('lop 3') || cat.includes('lớp 3')) {
    return {
      name: category || 'Level 1',
      bg: 'from-emerald-600 to-teal-700',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
      lightBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400',
      icon: GraduationCap,
      accent: 'text-emerald-600 dark:text-emerald-400',
      border: 'border-emerald-100 hover:border-emerald-400 dark:border-emerald-900/60'
    };
  }

  if (cat.includes('level 2') || cat === 'lv2' || cat.includes('trung cấp') || cat.includes('lop 6') || cat.includes('lớp 6')) {
    return {
      name: category || 'Level 2',
      bg: 'from-indigo-600 to-blue-700',
      badge: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800',
      lightBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400',
      icon: Layers,
      accent: 'text-indigo-600 dark:text-indigo-400',
      border: 'border-indigo-100 hover:border-indigo-400 dark:border-indigo-900/60'
    };
  }

  if (cat.includes('level 3') || cat === 'lv3' || cat.includes('nâng cao') || cat.includes('lop 10') || cat.includes('lớp 10')) {
    return {
      name: category || 'Level 3',
      bg: 'from-amber-600 to-orange-700',
      badge: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
      lightBg: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400',
      icon: Award,
      accent: 'text-amber-600 dark:text-amber-400',
      border: 'border-amber-100 hover:border-amber-400 dark:border-amber-900/60'
    };
  }

  // 1. Technology / Computing / Code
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
      badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      lightBg: 'bg-indigo-50 text-indigo-600',
      icon: Code2,
      accent: 'text-indigo-600',
      border: 'border-indigo-100 hover:border-indigo-400'
    };
  }

  // 2. Science / STEM / Physics / Chemistry / Biology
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
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      lightBg: 'bg-emerald-50 text-emerald-600',
      icon: FlaskConical,
      accent: 'text-emerald-600',
      border: 'border-emerald-100 hover:border-emerald-400'
    };
  }

  // 3. Mathematics / Statistics / Logic / Calculation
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
      badge: 'bg-violet-50 text-violet-700 border-violet-200',
      lightBg: 'bg-violet-50 text-violet-600',
      icon: Calculator,
      accent: 'text-violet-600',
      border: 'border-violet-100 hover:border-violet-400'
    };
  }

  // 4. Safety & Security / Cybersecurity / Privacy
  if (
    cat.includes('safety') ||
    cat.includes('security') ||
    cat.includes('cyber') ||
    cat.includes('privacy')
  ) {
    return {
      name: 'Safety & Security',
      bg: 'from-rose-600 to-red-700',
      badge: 'bg-rose-50 text-rose-700 border-rose-200',
      lightBg: 'bg-rose-50 text-rose-600',
      icon: ShieldCheck,
      accent: 'text-rose-600',
      border: 'border-rose-100 hover:border-rose-400'
    };
  }

  // 5. Communication & Collaboration / Teams
  if (
    cat.includes('collab') ||
    cat.includes('communicat') ||
    cat.includes('team') ||
    cat.includes('social')
  ) {
    return {
      name: 'Collaboration & Communication',
      bg: 'from-sky-600 to-cyan-700',
      badge: 'bg-sky-50 text-sky-700 border-sky-200',
      lightBg: 'bg-sky-50 text-sky-600',
      icon: Users,
      accent: 'text-sky-600',
      border: 'border-sky-100 hover:border-sky-400'
    };
  }

  // 6. Content Creation / Media / Design / Art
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
      badge: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
      lightBg: 'bg-fuchsia-50 text-fuchsia-600',
      icon: Palette,
      accent: 'text-fuchsia-600',
      border: 'border-fuchsia-100 hover:border-fuchsia-400'
    };
  }

  // 7. History / Humanities / Geography / Law / Citizenship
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
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      lightBg: 'bg-amber-50 text-amber-700',
      icon: Globe2,
      accent: 'text-amber-600',
      border: 'border-amber-100 hover:border-amber-400'
    };
  }

  // 8. Default / General Knowledge
  return {
    name: category || 'General Knowledge',
    bg: 'from-slate-700 to-indigo-800',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    lightBg: 'bg-slate-100 text-slate-700',
    icon: BookOpen,
    accent: 'text-indigo-600',
    border: 'border-slate-200 hover:border-slate-400'
  };
}
