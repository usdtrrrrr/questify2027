// components/quest/QuestBottomBar.tsx — Fixed bottom navigation bar with balanced Prev, Next, Check Answer, and Submit actions
'use client';

import React from 'react';
import { ArrowLeft, ArrowRight, Check, Loader2, Zap, RotateCcw } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { SingleQuestionEvaluation } from '@/hooks/quiz/types';

interface QuestBottomBarProps {
  activeMode: 'train' | 'test' | 'perfect' | null;
  currentIndex: number;
  totalQuestions: number;
  currentEval: SingleQuestionEvaluation | null;
  hasAnsweredCurrent: boolean;
  isCheckingSingle: boolean;
  submitting: boolean;
  submitError: string | null;
  onPrev: () => void;
  onNext: () => void;
  onCheckAnswer: () => void;
  onRequestSubmit: () => void;
}

export function QuestBottomBar({
  activeMode,
  currentIndex,
  totalQuestions,
  currentEval,
  hasAnsweredCurrent,
  isCheckingSingle,
  submitting,
  submitError,
  onPrev,
  onNext,
  onCheckAnswer,
  onRequestSubmit
}: QuestBottomBarProps) {
  const { t } = useLanguage();
  const isLast = currentIndex === totalQuestions - 1;

  return (
    <div
      id="quest-bottom-bar"
      className="fixed bottom-0 inset-x-0 z-40 p-3 sm:p-5 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] border-t-[0.5px] border-slate-200/80 dark:border-slate-800/80 shadow-[0_-8px_30px_rgba(0,0,0,0.04)] bg-slate-50/85 dark:bg-slate-900/85 backdrop-blur-[18px] transition-colors"
      style={{
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)'
      }}
    >
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between gap-2.5 sm:gap-4">
        {/* Previous Question Button */}
        {activeMode !== 'perfect' ? (
          <button
            type="button"
            onClick={onPrev}
            disabled={currentIndex === 0}
            id="runner-prev-btn"
            className={`px-3.5 sm:px-6 py-2.5 sm:py-3.5 min-h-[44px] font-bold rounded-2xl transition-all duration-150 flex items-center gap-1.5 sm:gap-2 text-xs sm:text-base border-2 active:scale-[0.97] ${
              currentIndex === 0
                ? 'text-slate-300 dark:text-slate-600 bg-slate-100/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800/60 cursor-not-allowed opacity-40 shadow-none'
                : 'text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700/80 hover:border-slate-400 dark:hover:border-slate-500 shadow-2xs cursor-pointer'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 shrink-0" />
            <span className="truncate">{t('questRunner.prevQuestionBtn')}</span>
          </button>
        ) : (
          <div className="w-1" />
        )}

        {/* Center / Right Action Area */}
        {activeMode === 'train' || activeMode === 'perfect' ? (
          <div>
            {!currentEval ? (
              <button
                type="button"
                id="train-check-answer-btn"
                onClick={onCheckAnswer}
                disabled={isCheckingSingle || !hasAnsweredCurrent}
                className={`px-4 sm:px-8 py-2.5 sm:py-3.5 min-h-[44px] font-bold rounded-2xl transition-all duration-150 shadow-md flex items-center gap-1.5 sm:gap-2 text-xs sm:text-base active:scale-[0.97] ${
                  !hasAnsweredCurrent
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed shadow-none border-2 border-transparent'
                    : 'bg-[#4F46E5] hover:bg-[#4338CA] text-white shadow-indigo-500/25 border-2 border-[#4F46E5] cursor-pointer'
                }`}
              >
                <span>{t('questRunner.checkAnswerBtn')}</span>
                {isCheckingSingle ? (
                  <Loader2 className="w-4 h-4 sm:w-4.5 sm:h-4.5 animate-spin" />
                ) : (
                  <Check className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                )}
              </button>
            ) : isLast ? (
              <button
                type="button"
                id={activeMode === 'perfect' && !currentEval.correct ? 'perfect-reset-btn' : 'train-finish-btn'}
                onClick={onNext}
                className={`px-4 sm:px-8 py-2.5 sm:py-3.5 min-h-[44px] ${
                  activeMode === 'perfect' && !currentEval.correct
                    ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/25 border-rose-600'
                    : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/25 border-emerald-600'
                } text-white font-bold rounded-2xl transition-all duration-150 shadow-md border-2 flex items-center gap-1.5 sm:gap-2 text-xs sm:text-base cursor-pointer active:scale-[0.97]`}
              >
                {activeMode === 'perfect' && !currentEval.correct ? (
                  <>
                    <RotateCcw className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                    <span>{t('quests.resetToStart')}</span>
                  </>
                ) : (
                  <span>{t('questRunner.finishPracticeBtn')}</span>
                )}
              </button>
            ) : (
              <button
                type="button"
                id={activeMode === 'perfect' && !currentEval.correct ? 'perfect-reset-btn' : 'train-next-btn'}
                onClick={onNext}
                className={`px-4 sm:px-8 py-2.5 sm:py-3.5 min-h-[44px] ${
                  activeMode === 'perfect' && !currentEval.correct
                    ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/25 border-rose-600'
                    : 'bg-[#4F46E5] hover:bg-[#4338CA] shadow-indigo-500/25 border-[#4F46E5]'
                } text-white font-bold rounded-2xl transition-all duration-150 shadow-md border-2 flex items-center gap-1.5 sm:gap-2 text-xs sm:text-base cursor-pointer active:scale-[0.97]`}
              >
                {activeMode === 'perfect' && !currentEval.correct ? (
                  <>
                    <RotateCcw className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                    <span>{t('quests.resetToStart')}</span>
                  </>
                ) : (
                  <>
                    <span>{t('questRunner.nextQuestionBtn')}</span>
                    <ArrowRight className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" />
                  </>
                )}
              </button>
            )}
          </div>
        ) : (
          isLast ? (
            <div className="flex flex-col items-end gap-2 relative">
              {submitError && (
                <span className="text-rose-600 font-bold text-xs bg-rose-50 border border-rose-200 px-3 py-1 rounded-lg absolute -top-10 right-0 whitespace-nowrap shadow-sm">
                  {submitError}
                </span>
              )}
              <button
                type="button"
                onClick={onRequestSubmit}
                disabled={submitting}
                id="test-submit-btn"
                className="px-4 sm:px-8 py-2.5 sm:py-3.5 min-h-[44px] bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-2xl transition-all duration-150 shadow-md shadow-amber-500/25 border-2 border-amber-500 flex items-center gap-1.5 sm:gap-2 text-xs sm:text-base cursor-pointer active:scale-[0.97]"
              >
                {submitting ? t('questRunner.submittingBtn') : t('questRunner.submitOfficialBtn')}
                <Zap className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onNext}
              id="test-next-btn"
              className="px-4 sm:px-8 py-2.5 sm:py-3.5 min-h-[44px] bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold rounded-2xl transition-all duration-150 shadow-md shadow-indigo-500/25 border-2 border-[#4F46E5] flex items-center gap-1.5 sm:gap-2 text-xs sm:text-base cursor-pointer active:scale-[0.97]"
            >
              <span>{t('questRunner.nextQuestionBtn')}</span>
              <ArrowRight className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" />
            </button>
          )
        )}
      </div>
    </div>
  );
}
