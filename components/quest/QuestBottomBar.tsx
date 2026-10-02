// components/quest/QuestBottomBar.tsx — Fixed bottom navigation bar with Prev, Next, Check Answer, and Submit actions
'use client';

import React from 'react';
import { ArrowRight, Check, Loader2, Zap, RotateCcw } from 'lucide-react';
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
    <div className="fixed bottom-0 inset-x-0 bg-slate-50/80 backdrop-blur-lg border-t-2 border-primary/10 p-4 sm:p-6 z-50 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.05)]">
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between">
        {activeMode !== 'perfect' ? (
          <button
            type="button"
            onClick={onPrev}
            disabled={currentIndex === 0}
            id="runner-prev-btn"
            className={`px-6 py-4 font-black rounded-2xl transition-all ${
              currentIndex === 0
                ? 'text-primary/40 bg-transparent cursor-not-allowed opacity-50'
                : 'text-primary bg-primary/10 hover:bg-primary/20 cursor-pointer'
            }`}
          >
            ← {t('questRunner.prevQuestionBtn')}
          </button>
        ) : (
          <div className="w-1" />
        )}

        {activeMode === 'train' || activeMode === 'perfect' ? (
          <div>
            {!currentEval ? (
              <button
                type="button"
                id="train-check-answer-btn"
                onClick={onCheckAnswer}
                disabled={isCheckingSingle || !hasAnsweredCurrent}
                className={`px-8 py-4 font-black rounded-2xl transition-all shadow-lg flex items-center gap-2 ${
                  !hasAnsweredCurrent
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                    : 'bg-primary hover:bg-primary/90 text-white shadow-primary/30 cursor-pointer'
                }`}
              >
                <span>{t('questRunner.checkAnswerBtn')}</span>
                {isCheckingSingle ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Check className="w-5 h-5" />
                )}
              </button>
            ) : isLast ? (
              <button
                type="button"
                id={activeMode === 'perfect' && !currentEval.correct ? 'perfect-reset-btn' : 'train-finish-btn'}
                onClick={onNext}
                className={`px-8 py-4 ${
                  activeMode === 'perfect' && !currentEval.correct
                    ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-300'
                    : 'bg-success hover:bg-success/90 shadow-success/30'
                } text-white font-black rounded-2xl transition-colors shadow-lg flex items-center gap-2 cursor-pointer`}
              >
                {activeMode === 'perfect' && !currentEval.correct ? (
                  <>
                    <RotateCcw className="w-5 h-5" />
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
                className={`px-8 py-4 ${
                  activeMode === 'perfect' && !currentEval.correct
                    ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-300'
                    : 'bg-primary hover:bg-primary/90 shadow-primary/30'
                } text-white font-black rounded-2xl transition-colors shadow-lg flex items-center gap-2 cursor-pointer`}
              >
                {activeMode === 'perfect' && !currentEval.correct ? (
                  <>
                    <RotateCcw className="w-5 h-5" />
                    <span>{t('quests.resetToStart')}</span>
                  </>
                ) : (
                  <>
                    <span>{t('questRunner.nextQuestionBtn')}</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            )}
          </div>
        ) : (
          isLast ? (
            <div className="flex flex-col items-end gap-2">
              {submitError && (
                <span className="text-danger font-bold text-sm bg-danger/10 px-3 py-1 rounded-lg absolute -top-10">
                  {submitError}
                </span>
              )}
              <button
                type="button"
                onClick={onRequestSubmit}
                disabled={submitting}
                id="test-submit-btn"
                className="px-8 py-4 bg-accent text-ink font-black rounded-2xl hover:bg-accent/90 transition-colors shadow-lg flex items-center gap-2 cursor-pointer"
              >
                {submitting ? t('questRunner.submittingBtn') : t('questRunner.submitOfficialBtn')}{' '}
                <Zap className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onNext}
              id="test-next-btn"
              className="px-8 py-4 bg-primary text-white font-black rounded-2xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/30 flex items-center gap-2 cursor-pointer"
            >
              {t('questRunner.nextQuestionBtn')} <span className="text-xl">→</span>
            </button>
          )
        )}
      </div>
    </div>
  );
}
