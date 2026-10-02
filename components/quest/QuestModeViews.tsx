// components/quest/QuestModeViews.tsx — View renderers for Mode Picker and Finished Mode Results
'use client';

import React from 'react';
import { Question } from '@/lib/types';
import { SingleQuestionEvaluation } from '@/hooks/quiz/types';
import { QuestModePicker } from './QuestModePicker';
import { TrainModeResult } from './TrainModeResult';
import { PerfectModeResult } from './PerfectModeResult';

interface QuestModeViewsProps {
  testId: string;
  testTitle: string;
  allowedModes: string[];
  activeMode: 'train' | 'test' | 'perfect' | null;
  showModePicker: boolean;
  trainFinished: boolean;
  questions: Question[];
  evaluations: Record<string, SingleQuestionEvaluation>;
  firstTryResults: Record<string, boolean>;
  bestStreak: number;
  totalTimeSeconds: number;
  perfectResetCount: number;
  wrongByQuestion: Record<string, number>;
  userName: string | null;
  startedAtTime: Date | null;
  completedAtTime: Date | null;
  onSelectMode: (mode: 'train' | 'test' | 'perfect') => void;
  onRestartPractice: () => void;
  onPracticeWrongOnly: (ids: string[]) => void;
}

export function QuestModeViews({
  testId,
  testTitle,
  allowedModes,
  activeMode,
  showModePicker,
  trainFinished,
  questions,
  evaluations,
  firstTryResults,
  bestStreak,
  totalTimeSeconds,
  perfectResetCount,
  wrongByQuestion,
  userName,
  startedAtTime,
  completedAtTime,
  onSelectMode,
  onRestartPractice,
  onPracticeWrongOnly
}: QuestModeViewsProps) {
  if (showModePicker && allowedModes.length > 1) {
    return (
      <QuestModePicker
        testId={testId}
        testTitle={testTitle}
        allowedModes={allowedModes}
        onSelectMode={onSelectMode}
      />
    );
  }

  if (activeMode === 'train' && trainFinished) {
    return (
      <TrainModeResult
        testId={testId}
        testTitle={testTitle}
        questions={questions}
        evaluations={evaluations}
        firstTryResults={firstTryResults}
        bestStreak={bestStreak}
        totalTimeSeconds={totalTimeSeconds}
        userName={userName}
        startedAt={startedAtTime}
        completedAt={completedAtTime}
        onRestartAll={onRestartPractice}
        onPracticeWrongOnly={onPracticeWrongOnly}
      />
    );
  }

  if (activeMode === 'perfect' && trainFinished) {
    return (
      <PerfectModeResult
        testId={testId}
        testTitle={testTitle}
        questions={questions}
        totalTimeSeconds={totalTimeSeconds}
        resetCount={perfectResetCount}
        wrongByQuestion={wrongByQuestion}
        userName={userName}
        startedAt={startedAtTime}
        completedAt={completedAtTime}
        onRetryToBeatRecord={onRestartPractice}
      />
    );
  }

  return null;
}
