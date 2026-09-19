'use client';

import React from 'react';

export const DIFFICULTY_THEMES: Record<string, string> = {
  easy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  hard: 'bg-rose-50 text-rose-700 border-rose-200'
};

export function getDifficultyTheme(difficulty?: string): string {
  const key = difficulty?.toLowerCase() || 'medium';
  return DIFFICULTY_THEMES[key] || 'bg-slate-50 text-slate-700 border-slate-200';
}

interface DifficultyBadgeProps {
  difficulty?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function DifficultyBadge({
  difficulty = 'Medium',
  size = 'sm',
  className = ''
}: DifficultyBadgeProps) {
  const theme = getDifficultyTheme(difficulty);
  const sizeClasses = size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[10px]';

  return (
    <span
      className={`rounded-md font-extrabold uppercase tracking-wider border ${theme} ${sizeClasses} ${className}`}
    >
      {difficulty}
    </span>
  );
}
