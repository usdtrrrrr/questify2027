// components/quest/QuestTimer.tsx — Pill-shaped status timer for quest runner
'use client';

import React from 'react';

export interface QuestTimerProps {
  formattedTime: string;
  mode: 'test' | 'train' | 'perfect' | null;
  secondsRemaining?: number;
  secondsElapsed?: number;
  totalDurationSeconds?: number;
  isUnderTwoMinutes?: boolean;
  isExpired?: boolean;
}

// Minimal clock icon with custom drawn hands (hour and minute hands at 3 o'clock)
function ClockHandsIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className || 'w-3 h-3'}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="6.5" strokeWidth="1.4" />
      <line x1="8" y1="8" x2="8" y2="4.2" strokeWidth="1.6" />
      <line x1="8" y1="8" x2="10.8" y2="8" strokeWidth="1.6" />
      <circle cx="8" cy="8" r="0.9" fill="currentColor" />
    </svg>
  );
}

export function QuestTimer({
  formattedTime,
  mode,
  isUnderTwoMinutes = false,
  isExpired = false
}: QuestTimerProps) {
  if (!mode) return null;

  const isWarning = mode === 'test' && (isUnderTwoMinutes || isExpired);

  const containerClasses = isWarning
    ? 'bg-red-50 text-red-600 border border-red-200 dark:bg-red-950/70 dark:text-red-300 dark:border-red-800 animate-pulse ring-1 ring-red-400/40 shadow-xs'
    : 'bg-slate-100/90 text-slate-700 border border-slate-200/80 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700 shadow-2xs';

  const tooltipText =
    mode === 'test'
      ? isWarning
        ? 'Thời gian sắp hết (< 2 phút)!'
        : 'Thời gian làm bài còn lại'
      : mode === 'train'
      ? 'Thời gian luyện tập'
      : 'Thời gian thi Hoàn Hảo';

  return (
    <div
      id={isWarning ? 'quest-timer-test-warning' : `quest-timer-${mode}-pill`}
      className={`h-6 sm:h-6.5 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 text-xs font-mono font-bold tracking-tight shrink-0 select-none transition-colors duration-200 ${containerClasses}`}
      title={tooltipText}
    >
      <ClockHandsIcon className={`w-3 h-3 shrink-0 ${isWarning ? 'text-red-500 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`} />
      <span className="leading-none">{formattedTime}</span>
    </div>
  );
}
