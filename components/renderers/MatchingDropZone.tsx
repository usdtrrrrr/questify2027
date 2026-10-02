'use client';

import React from 'react';
import { X, Check } from 'lucide-react';
import { isImageUrl } from '@/lib/utils/image-url';
import { MatchingImageThumbnail } from './MatchingImageThumbnail';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface MatchingDropZoneProps {
  term: string;
  idx: number;
  questionId: string;
  pairedDef?: string;
  isEvaluated: boolean;
  isPairCorrect: boolean;
  isPairWrong: boolean;
  isDragOver: boolean;
  isInputDisabled: boolean;
  selectedDef: string | null;
  onDrop: (droppedDef: string) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onTermClick: () => void;
  onUnpair: (e?: React.MouseEvent) => void;
}

export function MatchingDropZone({
  term,
  idx,
  questionId,
  pairedDef,
  isEvaluated,
  isPairCorrect,
  isPairWrong,
  isDragOver,
  isInputDisabled,
  selectedDef,
  onDrop,
  onDragOver,
  onDragLeave,
  onTermClick,
  onUnpair
}: MatchingDropZoneProps) {
  const { t } = useLanguage();
  const isImage = pairedDef ? isImageUrl(pairedDef) : false;

  let dropZoneClasses =
    'mt-3 p-3.5 sm:p-4 rounded-xl border-2 transition-all flex items-center min-h-[4.5rem] select-none ';

  if (isEvaluated) {
    if (isPairCorrect) {
      dropZoneClasses += 'border-success bg-success/10 text-success ring-2 ring-success/40 shadow-xs';
    } else if (isPairWrong) {
      dropZoneClasses += 'border-danger bg-danger/10 text-danger ring-2 ring-danger/40 shadow-xs';
    } else {
      dropZoneClasses += 'border-slate-200 bg-slate-50 text-slate-400 border-dashed opacity-60';
    }
  } else {
    if (isDragOver) {
      dropZoneClasses += 'border-accent bg-accent/15 border-dashed ring-2 ring-accent scale-[1.01]';
    } else if (pairedDef) {
      dropZoneClasses +=
        'border-primary/40 bg-primary/5 border-solid shadow-xs hover:border-primary/70 cursor-pointer';
    } else if (selectedDef) {
      dropZoneClasses +=
        'border-accent/80 bg-accent/10 border-dashed text-accent ring-2 ring-accent/30 cursor-pointer shadow-xs animate-pulse';
    } else {
      dropZoneClasses += 'border-slate-200 bg-slate-50 border-dashed text-slate-400';
    }
  }

  const handleCardClick = () => {
    if (isInputDisabled) return;
    if (selectedDef) {
      // Assign or re-assign
      onTermClick();
    } else if (pairedDef) {
      // "Click lại definition đã gán để bỏ chọn, trả về pool"
      onUnpair();
    }
  };

  return (
    <div
      id={`matching-term-card-${questionId}-${idx}`}
      className={`p-4 rounded-2xl border-2 transition-all shadow-xs flex flex-col select-none ${
        isEvaluated
          ? isPairCorrect
            ? 'border-success/30 bg-white'
            : isPairWrong
            ? 'border-danger/30 bg-white'
            : 'border-slate-200 bg-slate-50 opacity-70'
          : 'border-primary/15 bg-white'
      }`}
    >
      <div className="flex items-center justify-between px-1">
        <div className="font-bold text-ink text-base leading-snug select-none">{term}</div>
        {isEvaluated && (
          <div>
            {isPairCorrect && (
              <span className="px-2 py-0.5 bg-success text-white text-[10px] font-black rounded uppercase tracking-wider flex items-center gap-1 shadow-xs">
                <Check className="w-3 h-3 stroke-[3]" /> {t('questions.correct')}
              </span>
            )}
            {isPairWrong && (
              <span className="px-2 py-0.5 bg-danger text-white text-[10px] font-black rounded uppercase tracking-wider flex items-center gap-1 shadow-xs">
                <X className="w-3 h-3 stroke-[3]" /> {t('questions.incorrect')}
              </span>
            )}
            {!pairedDef && (
              <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[10px] font-bold rounded uppercase tracking-wider">
                {t('questions.unpaired')}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Embedded Drop Zone */}
      <div
        onDragOver={isInputDisabled ? undefined : onDragOver}
        onDragLeave={isInputDisabled ? undefined : onDragLeave}
        onDrop={
          isInputDisabled
            ? undefined
            : (e) => {
                e.preventDefault();
                const droppedDef = e.dataTransfer.getData('text/plain');
                if (droppedDef) {
                  onDrop(droppedDef);
                }
              }
        }
        onClick={handleCardClick}
        className={dropZoneClasses}
        title={pairedDef ? (isImage ? pairedDef : 'Click to unpair') : undefined}
      >
        {pairedDef ? (
          <div className="flex items-center justify-between w-full gap-3">
            <div className="flex-1 min-w-0">
              {isImage ? (
                <MatchingImageThumbnail src={pairedDef} alt={`Matched image for ${term}`} />
              ) : (
                <span
                  className={`font-semibold text-sm leading-relaxed ${
                    isEvaluated
                      ? isPairCorrect
                        ? 'text-success'
                        : isPairWrong
                        ? 'text-danger'
                        : 'text-primary'
                      : 'text-primary'
                  }`}
                >
                  {pairedDef}
                </span>
              )}
            </div>
            {!isInputDisabled && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUnpair(e);
                }}
                className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-xl transition-colors shrink-0 cursor-pointer"
                title={t('questions.unpair')}
                aria-label={t('questions.unpair')}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <div className="w-full text-center text-xs font-bold uppercase tracking-wider opacity-70 pointer-events-none">
            {isEvaluated
              ? t('questions.noDefAssigned')
              : selectedDef
              ? t('questions.clickToPair') || t('questions.tapToPlace')
              : t('questions.dropHere')}
          </div>
        )}
      </div>
    </div>
  );
}
