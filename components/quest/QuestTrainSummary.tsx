'use client';

import Link from 'next/link';
import { RotateCcw, Award, Sparkles, CheckCircle2, XCircle, Lightbulb } from 'lucide-react';
import { Question } from '@/lib/types';
import { SingleQuestionEvaluation } from '@/hooks/useQuizEngine';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface QuestTrainSummaryProps {
  testId?: string;
  levelId?: string;
  testTitle?: string;
  questions: Question[];
  evaluations: Record<string, SingleQuestionEvaluation>;
  onRestartPractice: () => void;
  onStartGradedTest: () => void;
}

export function QuestTrainSummary({
  testId,
  levelId,
  testTitle,
  questions,
  evaluations,
  onRestartPractice,
  onStartGradedTest
}: QuestTrainSummaryProps) {
  const { t } = useLanguage();
  const evalValues = Object.values(evaluations);
  const correctCount = evalValues.filter(e => e.correct).length;
  const answeredCount = evalValues.length;
  const totalCount = questions.length;
  const percentage = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  return (
    <div className="w-full max-w-3xl mx-auto self-center flex flex-col py-6 pb-16" id="train-summary-view">
      {/* Header */}
      <div className="bg-white rounded-3xl p-8 border-2 border-primary/15 shadow-md mb-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <Link 
            href="/quests" 
            className="text-xs font-bold text-primary hover:text-primary transition-colors inline-flex items-center gap-1"
          >
            ← {t('questRunner.backToQuests')}
          </Link>
          <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-bold rounded-full uppercase tracking-wider border border-primary/20">
            {t('quests.practiceTrain')}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {t('quests.practiceTrain')}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {testTitle || levelId} • {t('quests.modePracticeDesc')}
            </p>
          </div>

          <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="text-center">
              <div className="text-2xl font-black text-primary" id="train-score-display">
                {correctCount} / {totalCount}
              </div>
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                {t('results.score')}: {percentage}%
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-slate-100 flex flex-wrap items-center gap-3">
          <button
            onClick={onRestartPractice}
            id="train-restart-btn"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-xs font-bold rounded-xl shadow-sm transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> {t('results.retryTest')}
          </button>
          <button
            onClick={onStartGradedTest}
            id="train-switch-to-test-btn"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent/90 text-white text-xs font-bold rounded-xl shadow-sm transition-colors cursor-pointer"
          >
            <Award className="w-4 h-4" /> {t('quests.startTest')}
          </button>
        </div>
      </div>

      {/* Question Review List */}
      <div className="space-y-4" id="train-summary-questions-list">
        <h2 className="text-sm font-black text-slate-700 uppercase tracking-wider px-1">
          {t('results.questionBreakdown')} ({answeredCount}/{totalCount})
        </h2>

        {questions.map((q, idx) => {
          const ev = evaluations[q.id];
          const isCorrect = ev?.correct;

          return (
            <div 
              key={q.id || idx}
              id={`train-summary-item-${q.id}`}
              className="bg-white rounded-2xl p-6 border-2 border-slate-100 shadow-sm flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-bold text-slate-500 uppercase">
                    {q.category || 'General'}
                  </span>
                </div>

                {ev ? (
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 ${
                    isCorrect 
                      ? 'bg-success/10 text-success border border-success/30' 
                      : 'bg-warning/10 text-warning border border-warning/30'
                  }`}>
                    {isCorrect ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    {isCorrect ? t('results.correctLabel') : t('results.incorrectLabel')}
                  </span>
                ) : (
                  <span className="px-2.5 py-1 bg-slate-100 text-slate-500 text-xs font-medium rounded-full">
                    {t('results.unansweredLabel')}
                  </span>
                )}
              </div>

              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                {q.question_text}
              </h3>

              {ev && ev.explanation && (
                <div className="mt-2 bg-slate-50 border border-slate-200/70 p-3.5 rounded-xl text-xs text-slate-700 leading-relaxed">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5 mb-1 text-[11px]">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-500" /> {t('results.explanation')}
                  </div>
                  <p className="whitespace-pre-line text-slate-600">{ev.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
