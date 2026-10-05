// components/quest/QuestTimer.tsx — Circular progress ring timer for quest runner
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
      className={className || 'w-2.5 h-2.5'}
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
  secondsRemaining,
  secondsElapsed,
  totalDurationSeconds,
  isUnderTwoMinutes = false,
  isExpired = false
}: QuestTimerProps) {
  if (!mode) return null;

  const size = 52;
  const strokeWidth = 3.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Calculate progress ratio (0 to 1)
  let progressRatio = 1;

  if (mode === 'test') {
    if (isExpired) {
      progressRatio = 0;
    } else if (typeof secondsRemaining === 'number' && typeof totalDurationSeconds === 'number' && totalDurationSeconds > 0) {
      progressRatio = Math.max(0, Math.min(1, secondsRemaining / totalDurationSeconds));
    } else {
      // Fallback parser from mm:ss
      const parts = formattedTime.split(':').map(Number);
      if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        const total = parts[0] * 60 + parts[1];
        progressRatio = Math.max(0, Math.min(1, total / 1800)); // Default 30 min baseline
      }
    }
  } else {
    // Train & Perfect: smooth second cycle
    const currentSec = typeof secondsElapsed === 'number' ? secondsElapsed : 0;
    progressRatio = ((currentSec % 60) + 1) / 60;
  }

  const strokeDashoffset = circumference * (1 - progressRatio);

  // Styling by mode and status
  if (mode === 'test') {
    const isWarning = isUnderTwoMinutes || isExpired;
    const ringColor = isWarning ? '#DC2626' : '#4F46E5';
    const trackColor = isWarning ? 'rgba(220, 38, 38, 0.15)' : 'rgba(79, 70, 229, 0.15)';
    const textColor = isWarning ? 'text-red-600 dark:text-red-400' : 'text-[#4F46E5] dark:text-indigo-400';
    const containerClasses = isWarning
      ? 'bg-red-50/90 dark:bg-red-950/60 border border-red-300 dark:border-red-800 shadow-sm shadow-red-500/20 animate-pulse'
      : 'bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60 shadow-2xs';

    return (
      <div
        id={isWarning ? 'quest-timer-test-warning' : 'quest-timer-test-normal'}
        className={`relative flex items-center justify-center rounded-full shrink-0 transition-all ${containerClasses}`}
        style={{ width: size, height: size }}
        title={isWarning ? 'Thời gian sắp hết!' : 'Thời gian còn lại'}
      >
        <svg
          className="absolute inset-0 -rotate-90 pointer-events-none"
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
        >
          {/* Background Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />
          {/* Progress Ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>

        {/* Center Content: Icon + mm:ss */}
        <div className={`relative z-10 flex flex-col items-center justify-center ${textColor}`}>
          <ClockHandsIcon className="w-2.5 h-2.5 mb-0.5" />
          <span className="font-mono text-[9px] sm:text-[10px] font-black leading-none tracking-tighter">
            {formattedTime}
          </span>
        </div>
      </div>
    );
  }

  if (mode === 'perfect') {
    const ringColor = '#F59E0B';
    const trackColor = 'rgba(245, 158, 11, 0.2)';
    const textColor = 'text-amber-700 dark:text-amber-300';
    const containerClasses = 'bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 shadow-2xs';

    return (
      <div
        id="quest-timer-perfect"
        className={`relative flex items-center justify-center rounded-full shrink-0 transition-all ${containerClasses}`}
        style={{ width: size, height: size }}
        title="Tổng thời gian làm bài (Hoàn hảo)"
      >
        <svg
          className="absolute inset-0 -rotate-90 pointer-events-none"
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>

        <div className={`relative z-10 flex flex-col items-center justify-center ${textColor}`}>
          <ClockHandsIcon className="w-2.5 h-2.5 mb-0.5" />
          <span className="font-mono text-[9px] sm:text-[10px] font-black leading-none tracking-tighter">
            {formattedTime}
          </span>
        </div>
      </div>
    );
  }

  // Train Mode (Stopwatch count-up in Emerald / Teal)
  const ringColor = '#10B981';
  const trackColor = 'rgba(16, 185, 129, 0.18)';
  const textColor = 'text-emerald-700 dark:text-emerald-300';
  const containerClasses = 'bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs';

  return (
    <div
      id="quest-timer-train"
      className={`relative flex items-center justify-center rounded-full shrink-0 transition-all ${containerClasses}`}
      style={{ width: size, height: size }}
      title="Thời gian luyện tập"
    >
      <svg
        className="absolute inset-0 -rotate-90 pointer-events-none"
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
        />
      </svg>

      <div className={`relative z-10 flex flex-col items-center justify-center ${textColor}`}>
        <ClockHandsIcon className="w-2.5 h-2.5 mb-0.5" />
        <span className="font-mono text-[9px] sm:text-[10px] font-black leading-none tracking-tighter">
          {formattedTime}
        </span>
      </div>
    </div>
  );
}
