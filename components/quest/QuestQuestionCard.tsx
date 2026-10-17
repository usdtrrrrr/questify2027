// components/quest/QuestQuestionCard.tsx — Main question content, responsive typography hierarchy, smooth transition, image lightbox zoom, and explanation card
'use client';

import React, { useState } from 'react';
import { Flag, Lightbulb, RotateCcw, ZoomIn } from 'lucide-react';
import { Question } from '@/lib/types';
import { AnswerInput } from '@/components/AnswerInput';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { SingleQuestionEvaluation } from '@/hooks/quiz/types';
import { ImageLightboxModal } from './ImageLightboxModal';
import { resolveImageSrc } from '@/lib/utils/resolveImageSrc';
import { QuestionImageFallback } from '@/components/ui/QuestionImageFallback';

interface QuestQuestionCardProps {
  currentQ: Question;
  activeMode: 'train' | 'test' | 'perfect' | null;
  answer: unknown;
  currentEval: SingleQuestionEvaluation | null;
  isFlagged: boolean;
  submitting: boolean;
  streak: number;
  imgLoaded: boolean;
  fontSize?: 'sm' | 'md' | 'lg';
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
  fontSize = 'md',
  onSetImgLoaded,
  onToggleFlag,
  onAnswerChange
}: QuestQuestionCardProps) {
  const { t } = useLanguage();
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const isInteractiveMedia = ['hotspot', 'svg_coloring', 'coloring', 'target_identification'].includes(currentQ.question_type);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setImgError(false);
  }, [currentQ.id, currentQ.image_url]);

  // Parse paragraphs for typographic hierarchy (bold instruction line + comfortable reading body)
  const rawText = currentQ.question_text || '';
  const paragraphs = rawText.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const isLongText = rawText.length > 120 || paragraphs.length > 1;

  // Typographic hierarchy sizing based on length and user font size setting
  const promptSizeClass =
    fontSize === 'sm'
      ? (isLongText ? 'text-base sm:text-lg lg:text-xl font-bold text-ink leading-snug' : 'text-lg sm:text-xl font-bold text-ink leading-snug')
      : fontSize === 'lg'
      ? (isLongText ? 'text-xl sm:text-2xl lg:text-3xl font-bold text-ink leading-snug' : 'text-2xl sm:text-3xl font-bold text-ink leading-snug')
      : (isLongText ? 'text-lg sm:text-xl lg:text-2xl font-bold text-ink leading-snug' : 'text-xl sm:text-2xl font-bold text-ink leading-snug');

  const bodySizeClass =
    fontSize === 'sm'
      ? 'text-sm sm:text-base font-medium text-slate-700 dark:text-slate-200 leading-relaxed'
      : fontSize === 'lg'
      ? 'text-lg sm:text-xl font-medium text-slate-700 dark:text-slate-200 leading-relaxed'
      : 'text-base sm:text-lg font-medium text-slate-700 dark:text-slate-200 leading-relaxed';

  return (
    <>
      <div
        key={currentQ.id}
        className="bg-white p-6 sm:p-8 md:p-10 lg:p-12 rounded-3xl border border-slate-200/90 flex flex-col shadow-xs animate-in fade-in-50 slide-in-from-right-2 duration-200"
      >
        <div className="flex items-start justify-between gap-4 mb-8">
          <div className="flex-1 min-w-0" id={`quest-question-text-${currentQ.id}`}>
            {paragraphs.length > 1 ? (
              <div className="space-y-3">
                <h3 className={promptSizeClass}>
                  {paragraphs[0]}
                </h3>
                {paragraphs.slice(1).map((para, pIdx) => (
                  <p key={pIdx} className={bodySizeClass}>
                    {para}
                  </p>
                ))}
              </div>
            ) : (
              <h3 className={promptSizeClass}>
                {rawText}
              </h3>
            )}
          </div>

          {activeMode !== 'perfect' && (
            <button
              type="button"
              onClick={() => onToggleFlag(currentQ.id)}
              className={`p-2 rounded-xl border flex-shrink-0 transition-all duration-150 active:scale-95 cursor-pointer ${
                isFlagged
                  ? 'bg-warning/20 border-warning text-warning-foreground'
                  : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-warning/10 hover:border-warning/30 hover:text-warning-foreground'
              }`}
              title={t('quests.flagForReview') || 'Đánh dấu xem lại'}
              id="quest-flag-btn"
            >
              <Flag className={`w-5 h-5 ${isFlagged ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        {/* Question Image (Click to Open Lightbox) */}
        {currentQ.image_url && !isInteractiveMedia && (
          <div className="mb-8 rounded-2xl overflow-hidden border-2 border-primary/10 bg-slate-50/80 flex justify-center p-3 relative group">
            {imgError ? (
              <QuestionImageFallback className="my-2" />
            ) : (
              <div
                className="relative min-h-[200px] w-full flex items-center justify-center cursor-zoom-in"
                onClick={() => setIsLightboxOpen(true)}
                title={t('quests.clickToEnlarge') || 'Nhấn để xem ảnh phóng to'}
              >
                {!imgLoaded && (
                  <div className="absolute inset-0 bg-slate-100 animate-pulse rounded-xl" />
                )}
                <img
                  src={resolveImageSrc(currentQ.image_url)}
                  alt="Question visual reference"
                  onLoad={() => onSetImgLoaded(true)}
                  onError={() => {
                    setImgError(true);
                    onSetImgLoaded(true);
                  }}
                  className={`max-h-72 object-contain rounded-xl transition-all duration-300 group-hover:scale-[1.015] ${
                    imgLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                {/* Zoom overlay hint */}
                <div className="absolute bottom-2 right-2 px-2.5 py-1 bg-slate-900/75 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity backdrop-blur-xs shadow-md">
                  <ZoomIn className="w-3.5 h-3.5 text-slate-200" />
                  <span className="hidden sm:inline">{t('quests.clickToEnlarge') || 'Phóng to'}</span>
                </div>
              </div>
            )}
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

      {/* Full-Screen Lightbox Modal for Question Image */}
      {currentQ.image_url && !isInteractiveMedia && (
        <ImageLightboxModal
          isOpen={isLightboxOpen}
          imageUrl={resolveImageSrc(currentQ.image_url)}
          altText={currentQ.question_text}
          onClose={() => setIsLightboxOpen(false)}
        />
      )}
    </>
  );
}
