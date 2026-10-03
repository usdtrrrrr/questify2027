// components/quest/TrainModeResult.tsx — Dedicated, encouraging results component for Train Mode
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Sparkles, 
  Flame, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  RotateCcw, 
  Lightbulb, 
  Target, 
  ArrowLeft,
  Filter,
  Check,
  Minus
} from 'lucide-react';
import { Question } from '@/lib/types';
import { SingleQuestionEvaluation } from '@/hooks/useQuizEngine';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { formatDurationMMSS } from '@/lib/utils/duration-formatter';
import { CommonResultHeader } from '@/components/results/CommonResultHeader';
import { AnswerDisplay } from '@/components/results/AnswerDisplay';

export interface TrainModeResultProps {
  testId: string;
  testTitle?: string;
  questions: Question[];
  evaluations: Record<string, SingleQuestionEvaluation>;
  firstTryResults?: Record<string, boolean>; // true = first try correct, false = first try wrong
  bestStreak: number;
  totalTimeSeconds: number;
  userName?: string | null;
  startedAt?: Date | string | null;
  completedAt?: Date | string | null;
  onRestartAll: () => void;
  onPracticeWrongOnly: (wrongQuestionIds: string[]) => void;
}

export function TrainModeResult({
  testId,
  testTitle,
  questions,
  evaluations,
  firstTryResults = {},
  bestStreak,
  totalTimeSeconds,
  userName,
  startedAt,
  completedAt,
  onRestartAll,
  onPracticeWrongOnly
}: TrainModeResultProps) {
  const { t } = useLanguage();
  const [filterMode, setFilterMode] = useState<'all' | 'wrong'>('all');

  // Compute metrics
  const totalQuestions = questions.length;
  const evalList = Object.entries(evaluations);
  const correctCount = evalList.filter(([_, ev]) => ev.correct).length;
  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  // First try statistics
  const firstTryCorrectCount = Object.values(firstTryResults).filter(v => v === true).length;
  const firstTryIncorrectCount = Object.values(firstTryResults).filter(v => v === false).length;

  // Identify wrong questions
  const wrongQuestions = questions.filter(q => {
    const ev = evaluations[q.id];
    return !ev || !ev.correct || firstTryResults[q.id] === false;
  });
  const wrongQuestionIds = wrongQuestions.map(q => q.id);

  const displayedQuestions = filterMode === 'wrong' 
    ? questions.filter(q => wrongQuestionIds.includes(q.id))
    : questions;

  const formattedTime = formatDurationMMSS(totalTimeSeconds || 0);

  // Motivational message
  const getEncouragement = () => {
    if (percentage >= 90) return t('results.encouragementMaster');
    if (percentage >= 60) return t('results.encouragementGood');
    return t('results.encouragementNeedsWork');
  };

  return (
    <div className="w-full max-w-4xl mx-auto self-center flex flex-col py-6 pb-20" id="train-mode-result-container">
      {/* Top Breadcrumb */}
      <div className="mb-6 flex items-center justify-between">
        <Link 
          href="/quests" 
          className="text-xs font-bold text-slate-600 hover:text-primary transition-colors inline-flex items-center gap-1.5"
          id="train-back-quests-btn"
        >
          <ArrowLeft className="w-4 h-4" /> {t('results.backToQuests')}
        </Link>
        <div className="text-xs text-slate-600 font-medium">
          <span>{testTitle || testId}</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span className="text-primary font-semibold">{t('quests.practiceTrain')}</span>
        </div>
      </div>

      {/* Common Result Header */}
      <CommonResultHeader 
        testTitle={testTitle || testId}
        userName={userName}
        startedAt={startedAt}
        completedAt={completedAt}
        durationSeconds={totalTimeSeconds || 0}
        mode="train"
        variant="light"
      />

      {/* Hero Card with Warm, Encouraging Tone */}
      <div className="bg-gradient-to-br from-emerald-50/80 via-teal-50/40 to-sky-50/70 border border-emerald-200/80 rounded-3xl p-8 sm:p-10 shadow-xs mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-emerald-700 font-bold text-xs uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>{t('results.trainHeader')}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              {percentage >= 80 ? '🎉 Luyện tập tuyệt vời!' : '🌱 Hoàn thành phiên luyện tập!'}
            </h1>
            <p className="text-slate-600 text-sm max-w-xl leading-relaxed">
              {getEncouragement()}
            </p>
          </div>

          {/* Large Score Circle / Badge */}
          <div className="flex items-center gap-4 bg-white/90 backdrop-blur-xs p-5 rounded-2xl border border-emerald-200 shadow-xs self-start md:self-auto">
            <div className="text-center min-w-[100px]">
              <div className="text-3xl sm:text-4xl font-black text-emerald-600 tracking-tight" id="train-final-score">
                {correctCount}/{totalQuestions}
              </div>
              <div className="text-xs font-bold text-slate-500 mt-0.5">
                {percentage}% {t('results.totalScore')}
              </div>
            </div>
          </div>
        </div>

        {/* 4 Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-8 pt-8 border-t border-emerald-200/60">
          {/* Stat 1: First try correct */}
          <div className="bg-white/80 rounded-2xl p-4 border border-emerald-100/90 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 mb-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{t('results.firstTryCorrect')}</span>
            </div>
            <div className="text-2xl font-black text-slate-900" id="train-first-try-correct">
              {firstTryCorrectCount} <span className="text-xs text-slate-600 font-medium">/ {totalQuestions}</span>
            </div>
          </div>

          {/* Stat 2: First try incorrect */}
          <div className="bg-white/80 rounded-2xl p-4 border border-amber-100/90 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 mb-1">
              <XCircle className="w-4 h-4 text-amber-600" />
              <span>{t('results.firstTryIncorrect')}</span>
            </div>
            <div className="text-2xl font-black text-slate-900" id="train-first-try-incorrect">
              {firstTryIncorrectCount} <span className="text-xs text-slate-600 font-medium">câu</span>
            </div>
          </div>

          {/* Stat 3: Best Streak */}
          <div className="bg-white/80 rounded-2xl p-4 border border-orange-100/90 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-700 mb-1">
              <Flame className="w-4 h-4 text-orange-600" />
              <span>{t('results.bestStreak')}</span>
            </div>
            <div className="text-2xl font-black text-slate-900 flex items-center gap-1" id="train-best-streak">
              <span>{bestStreak || correctCount}</span>
              <span className="text-xs text-slate-600 font-medium">câu</span>
            </div>
          </div>

          {/* Stat 4: Time Elapsed */}
          <div className="bg-white/80 rounded-2xl p-4 border border-sky-100/90 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-700 mb-1">
              <Clock className="w-4 h-4 text-sky-600" />
              <span>{t('results.timeSpent')}</span>
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono tracking-tight" id="train-total-time">
              {formattedTime}
            </div>
          </div>
        </div>

        {/* Action Buttons Bar */}
        <div className="mt-8 pt-6 border-t border-emerald-200/60 flex flex-wrap items-center gap-3">
          {wrongQuestionIds.length > 0 && (
            <button
              onClick={() => onPracticeWrongOnly(wrongQuestionIds)}
              id="train-practice-wrong-btn"
              className="inline-flex items-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Target className="w-4 h-4" /> {t('results.practiceWrong')} ({wrongQuestionIds.length})
            </button>
          )}

          <button
            onClick={onRestartAll}
            id="train-restart-all-btn"
            className="inline-flex items-center gap-2 px-5 py-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> {t('results.restartFromBeginning')}
          </button>

          <Link
            href="/quests"
            id="train-return-quests-btn"
            className="inline-flex items-center gap-2 px-5 py-3 text-slate-600 hover:text-slate-900 text-xs font-semibold rounded-xl transition-colors ml-auto"
          >
            {t('results.backToQuests')} →
          </Link>
        </div>
      </div>

      {/* Section Header & Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-lg font-black text-slate-900 tracking-tight">
            {t('results.detailedReview')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Xem lại đáp án chuẩn và lời giải thích chi tiết cho từng câu
          </p>
        </div>

        {/* Filter Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            id="train-filter-all-btn"
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
              filterMode === 'all'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t('results.allQuestions')} ({questions.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('wrong')}
            id="train-filter-wrong-btn"
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
              filterMode === 'wrong'
                ? 'bg-white text-amber-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <Filter className="w-3 h-3" />
              {t('results.wrongOnly')} ({wrongQuestionIds.length})
            </span>
          </button>
        </div>
      </div>

      {/* Review Questions List */}
      <div className="space-y-4" id="train-review-list">
        {displayedQuestions.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-500 text-sm">
            🎉 Không có câu nào sai trong phiên luyện tập này!
          </div>
        ) : (
          displayedQuestions.map((q, idx) => {
            const ev = evaluations[q.id];
            const isAnswered = ev !== undefined && ev !== null;
            const wasFirstTryCorrect = firstTryResults[q.id] === true;
            const isEvalCorrect = ev?.correct === true;
            const isSkipped = !isAnswered;

            return (
              <div 
                key={q.id || idx}
                id={`train-review-item-${q.id}`}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                    <span className="w-6 h-6 rounded-md bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center">
                      {questions.findIndex(item => item.id === q.id) + 1}
                    </span>
                    <span>{q.category || 'Chung'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[11px] font-mono text-slate-400">{q.id}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isSkipped ? (
                      <span className="text-xs font-bold text-slate-600 bg-slate-100 border border-slate-300/80 px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                        <Minus className="w-3.5 h-3.5 text-slate-500" /> {t('results.skippedLabel')}
                      </span>
                    ) : wasFirstTryCorrect ? (
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {t('results.firstTryCorrect')}
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200/80 px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> {t('results.incorrectLabel')}
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="text-base font-bold text-slate-900 leading-snug whitespace-pre-wrap">
                  {q.question_text}
                </h3>

                {/* If skipped, show a compact note */}
                {isSkipped && (
                  <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100/80 border border-slate-200 text-xs text-slate-500">
                    <Minus className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-semibold italic">{t('results.unansweredLabel')}</span>
                  </div>
                )}

                {/* Correct Answer Preview if available */}
                {ev && ev.correctAnswer !== undefined && ev.correctAnswer !== null && (
                  <div className="bg-emerald-50/60 border border-emerald-200/70 p-3.5 rounded-xl text-xs text-emerald-950">
                    <div className="font-bold flex items-center gap-1.5 mb-1.5 text-[11px] text-emerald-800 uppercase tracking-wider">
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> {t('results.correctAnswer')}:
                    </div>
                    <div className="font-medium text-slate-800">
                      <AnswerDisplay
                        question={{ ...q, questionType: q.question_type }}
                        answerData={ev.correctAnswer}
                        isYourAnswer={false}
                        isCorrect={isEvalCorrect}
                        correctAnswerData={ev.correctAnswer}
                      />
                    </div>
                  </div>
                )}

                {/* Explanation */}
                {ev && ev.explanation && (
                  <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-xl text-xs text-slate-700 leading-relaxed">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5 mb-1.5 text-xs">
                      <Lightbulb className="w-4 h-4 text-amber-500" /> {t('results.explanation')}
                    </div>
                    <p className="whitespace-pre-line text-slate-600">{ev.explanation}</p>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
