// components/quest/QuestTimer.tsx — Visual Timer component for Quest Runner
'use client';

import React from 'react';
import { Clock, AlertTriangle, Timer, Zap } from 'lucide-react';

export interface QuestTimerProps {
  formattedTime: string;
  mode: 'test' | 'train' | 'perfect' | null;
  isUnderTwoMinutes?: boolean;
  isExpired?: boolean;
}

export function QuestTimer({
  formattedTime,
  mode,
  isUnderTwoMinutes = false,
  isExpired = false
}: QuestTimerProps) {
  if (!mode) return null;

  if (mode === 'test') {
    if (isUnderTwoMinutes || isExpired) {
      return (
        <div
          id="quest-timer-test-warning"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-red-50 text-red-600 border border-red-300 shadow-sm shadow-red-500/20 animate-pulse tracking-wide"
          title="Thời gian sắp hết!"
        >
          <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
          <span className="font-mono text-sm tracking-wider">{formattedTime}</span>
        </div>
      );
    }

    return (
      <div
        id="quest-timer-test-normal"
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200/80 shadow-xs tracking-wide"
        title="Thời gian còn lại"
      >
        <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
        <span className="font-mono text-sm tracking-wider">{formattedTime}</span>
      </div>
    );
  }

  if (mode === 'perfect') {
    return (
      <div
        id="quest-timer-perfect"
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200/80 shadow-xs tracking-wide"
        title="Tổng thời gian làm bài"
      >
        <Zap className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span className="font-mono text-sm tracking-wider">{formattedTime}</span>
      </div>
    );
  }

  // Train Mode (Stopwatch count-up)
  return (
    <div
      id="quest-timer-train"
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/80 shadow-xs tracking-wide"
      title="Thời gian luyện tập"
    >
      <Timer className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
      <span className="font-mono text-sm tracking-wider">{formattedTime}</span>
    </div>
  );
}
