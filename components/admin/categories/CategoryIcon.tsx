// components/admin/categories/CategoryIcon.tsx — Icon rendering helper with theme colors
'use client';

import React from 'react';
import {
  GraduationCap,
  Layers,
  Award,
  BookOpen,
  Sparkles,
  Code,
  Shield,
  Zap,
  Compass,
  Brain,
  Calculator,
  Laptop
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  GraduationCap,
  Layers,
  Award,
  BookOpen,
  Sparkles,
  Code,
  Shield,
  Zap,
  Compass,
  Brain,
  Calculator,
  Laptop
};

const COLOR_CLASSES: Record<string, { bg: string; text: string; border: string }> = {
  emerald: { bg: 'bg-emerald-50 dark:bg-emerald-950/60', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-200 dark:border-emerald-800' },
  indigo: { bg: 'bg-indigo-50 dark:bg-indigo-950/60', text: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-200 dark:border-indigo-800' },
  amber: { bg: 'bg-amber-50 dark:bg-amber-950/60', text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-200 dark:border-amber-800' },
  rose: { bg: 'bg-rose-50 dark:bg-rose-950/60', text: 'text-rose-600 dark:text-rose-400', border: 'border-rose-200 dark:border-rose-800' },
  sky: { bg: 'bg-sky-50 dark:bg-sky-950/60', text: 'text-sky-600 dark:text-sky-400', border: 'border-sky-200 dark:border-sky-800' },
  purple: { bg: 'bg-purple-50 dark:bg-purple-950/60', text: 'text-purple-600 dark:text-purple-400', border: 'border-purple-200 dark:border-purple-800' },
  teal: { bg: 'bg-teal-50 dark:bg-teal-950/60', text: 'text-teal-600 dark:text-teal-400', border: 'border-teal-200 dark:border-teal-800' },
  orange: { bg: 'bg-orange-50 dark:bg-orange-950/60', text: 'text-orange-600 dark:text-orange-400', border: 'border-orange-200 dark:border-orange-800' },
  slate: { bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-600 dark:text-slate-400', border: 'border-slate-200 dark:border-slate-700' }
};

interface CategoryIconProps {
  iconName?: string;
  colorName?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function CategoryIcon({
  iconName = 'BookOpen',
  colorName = 'indigo',
  size = 'md',
  className = ''
}: CategoryIconProps) {
  const IconComp = ICON_MAP[iconName] || BookOpen;
  const colorStyle = COLOR_CLASSES[colorName] || COLOR_CLASSES.indigo;

  const sizeClasses = {
    sm: 'w-7 h-7 rounded-lg text-xs',
    md: 'w-9 h-9 rounded-xl text-sm',
    lg: 'w-11 h-11 rounded-2xl text-base'
  }[size];

  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4.5 h-4.5',
    lg: 'w-5.5 h-5.5'
  }[size];

  return (
    <div
      className={`inline-flex items-center justify-center border shrink-0 ${sizeClasses} ${colorStyle.bg} ${colorStyle.text} ${colorStyle.border} ${className}`}
    >
      <IconComp className={iconSizes} />
    </div>
  );
}
