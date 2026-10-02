// components/quest/QuestQuestionCard.tsx — Main question content, image display, answer input, and explanation card
'use client';

import React from 'react';
import { Flag, Lightbulb, RotateCcw } from 'lucide-react';
import { Question } from '@/lib/types';
import { AnswerInput } from '@/components/AnswerInput';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { SingleQuestionEvaluation } from '@/hooks/quiz/types';

interface QuestQuestionCardProps {
  currentQ: Question;
  activeMode: 'train' | 'test' | 'perfect' | null;
  answer: unknown;
  currentEval: SingleQuestionEvaluation | null;
  isFlagged: boolean;
  submitting: boolean;
  streak: number;
  imgLoaded: boolean;
  onSetImgLoaded: (loaded: boolean) => void;
  onToggleFlag: (qId: string) => void;
  onAnswerChange: (val: unknown) => void;
}

export function QuestQuestionCard({
  currentQ,
  activeMode,
  answer,
  currentEval,
  isFlagged,
  submitting,
  streak,
  imgLoaded,
  onSetImgLoaded,
  onToggleFlag,
  onAnswerChange
}: QuestQuestionCardProps) {
  const { t } = useLanguage();
  const isInteractiveMedia = ['hotspot', 'svg_coloring', 'coloring', 'target_identification'].includes(currentQ.question_type);

  return (
    <div className="bg-white p-6 sm:p-8 md:p-10 lg:p-12 rounded-3xl border border-slate-200/90 flex flex-col shadow-xs">
      <div className="flex items-start justify-between gap-4 mb-8">
        <h3 className="text-2xl lg:text-3xl font-black text-ink whitespace-pre-wrap leading-tight flex-1">
          {currentQ.question_text}
        </h3>
        {activeMode !== 'perfect' && (
          <button
            type="button"
            onClick={() => onToggleFlag(currentQ.id)}
            className={`p-2 rounded-xl border flex-shrink-0 transition-colors cursor-pointer ${
              isFlagged
                ? 'bg-warning/20 border-warning text-warning-foreground'
                : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-warning/10 hover:border-warning/30 hover:text-warning-foreground'
            }`}
            title={t('quests.flagForReview') || 'Flag for review'}
            id="quest-flag-btn"
          >
            <Flag className={`w-5 h-5 ${isFlagged ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      {currentQ.image_url && !isInteractiveMedia && (
        <div className="mb-8 rounded-xl overflow-hidden border-2 border-primary/10 bg-slate-50 flex justify-center p-2">
          <div className="relative min-h-[200px] w-full flex items-center justify-center">
            {!imgLoaded && (
              <div className="absolute inset-0 bg-slate-100 animate-pulse rounded-xl" />
            )}
            <img
              src={currentQ.image_url}
              alt="Question visual reference"
              onLoad={() => onSetImgLoaded(true)}
              className={`max-h-64 object-contain rounded-lg transition-opacity duration-300 ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </div>
        </div>
      )}

      {activeMode === 'perfect' && currentEval && !currentEval.correct && (
        <div
          id="perfect-mode-reset-banner"
          className="mt-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800 font-bold flex items-center gap-2.5 animate-in fade-in"
        >
          <RotateCcw className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{t('quests.perfectResetNotice')}</span>
        </div>
      )}

      <div>
        <AnswerInput
          question={currentQ}
          value={answer}
          onChange={onAnswerChange}
          evaluation={(activeMode === 'train' || activeMode === 'perfect') ? currentEval : null}
          disabled={((activeMode === 'train' || activeMode === 'perfect') && Boolean(currentEval)) || submitting}
        />
      </div>

      {/* Compact Train/Perfect Mode Explanation Strip */}
      {(activeMode === 'train' || activeMode === 'perfect') && currentEval && (
        <div
          id={`train-explanation-strip-${currentQ.id}`}
          className="mt-4 p-3.5 sm:p-4 rounded-xl bg-slate-50 border border-slate-200/90 text-xs sm:text-sm text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-1"
        >
          <div className="flex items-start sm:items-center gap-2.5 flex-1 min-w-0">
            <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5 sm:mt-0" />
            <span className="leading-relaxed whitespace-pre-line text-slate-700">
              {currentEval.explanation ||
                (currentEval.correct
                  ? t('questRunner.correctFeedback')
                  : t('questRunner.incorrectFeedback'))}
            </span>
          </div>
          <div className="shrink-0 flex items-center gap-2 self-end sm:self-center">
            {currentEval.correct && streak >= 2 && (
              <span
                id="explanation-streak-badge"
                className={`px-2.5 py-1 text-[11px] font-black rounded-lg flex items-center gap-1 animate-in zoom-in-90 ${
                  streak >= 4
                    ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-xs'
                    : 'bg-amber-500/10 text-amber-600 border border-amber-500/30'
                }`}
              >
                <span>🔥</span>
                <span>x{streak}</span>
              </span>
            )}
            <span
              className={`px-2.5 py-1 text-[11px] font-black rounded-lg ${
                currentEval.correct
                  ? 'bg-success/10 text-success border border-success/30'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {currentEval.correct ? '+10 pts' : '0 pts'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
