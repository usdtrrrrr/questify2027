// components/quests/QuestCard.tsx — Calm Model 3 test card with 3px level top bar, white surface, and single dark primary CTA
'use client';

import React from 'react';
import { Lock, BookOpen, Award, Zap, Loader2 } from 'lucide-react';
import {
  getQuestLevelTheme,
  resolveQuestAllowedModes,
  type SharedQuestPlayMode
} from '@/lib/utils/category-theme';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import type { LevelSummary } from '@/lib/repository';

export type QuestPlayMode = SharedQuestPlayMode;

export interface QuestCardProps {
  level: LevelSummary;
  userId?: string | null;
  userRole?: string;
  isGuest?: boolean;
  isStarting: boolean;
  startingMode?: QuestPlayMode | null;
  onStart: (level: LevelSummary, mode: QuestPlayMode) => void;
  onOpenCodeModal?: () => void;
}

export function QuestCard({
  level,
  userRole = 'user',
  isGuest = false,
  isStarting,
  startingMode = null,
  onStart,
  onOpenCodeModal
}: QuestCardProps): React.ReactElement {
  const { t } = useLanguage();

  const effectiveGuest = Boolean(isGuest || userRole === 'guest');

  const hasAccessCode = Boolean(
    level.accessCode || (Array.isArray(level.accessCodes) && level.accessCodes.length > 0)
  );
  const requiresCode = Boolean(level.requiresCode ?? (hasAccessCode && !level.isPublic));

  const levelTheme = getQuestLevelTheme(level);
  const levelLabel = levelTheme.canonicalLabel || t('quests.categoryOther');

  const isCompleted = level.attemptStatus === 'completed';
  const highestScore = typeof level.highestScore === 'number' ? level.highestScore : null;
  const showBestScore = isCompleted && highestScore !== null;

  const durationText = level.duration || `40 ${t('quests.minutes')}`;

  const { visibleModes, primaryMode } = resolveQuestAllowedModes(
    level.allowedModes,
    effectiveGuest
  );

  const handleModeClick = (mode: QuestPlayMode) => {
    if (isStarting) return;
    onStart(level, mode);
  };

  return (
    <article
      id={`quest-card-${level.id}`}
      className={`group relative overflow-hidden rounded-2xl border ${levelTheme.cardSurface} ${levelTheme.cardBorder} flex flex-col justify-between shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 ease-out motion-reduce:transition-none motion-reduce:hover:transform-none`}
    >
      {/* 3px Level Accent Bar at Top */}
      <div
        id={`quest-level-bar-${level.id}`}
        className={`h-[3px] w-full shrink-0 ${levelTheme.topBar}`}
        aria-hidden="true"
      />

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
        <div className="space-y-2">
          {/* Top Row: Quiet Unboxed Level Label + Optional Lock Button */}
          <div className="flex items-center justify-between gap-2">
            <span
              id={`quest-level-label-${level.id}`}
              className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-tight truncate"
            >
              {levelLabel}
            </span>

            {requiresCode && (
              <button
                type="button"
                id={`quest-lock-indicator-${level.id}`}
                onClick={() => onOpenCodeModal?.()}
                title={t('quests.requiresCodeBadge')}
                aria-label={t('quests.requiresCodeBadge')}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition-colors duration-200 cursor-pointer shrink-0"
              >
                <Lock className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <span>{t('quests.requiresCodeBadge')}</span>
              </button>
            )}
          </div>

          {/* Quest Title */}
          <h3 className="text-base sm:text-lg font-bold text-ink dark:text-slate-50 leading-snug line-clamp-2">
            {level.name}
          </h3>

          {/* Unboxed Metadata: "số câu · thời gian" (+ "· Điểm cao nhất" ONLY when completed) */}
          <p
            id={`quest-meta-${level.id}`}
            className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-1 leading-normal"
          >
            <span>
              {level.questionCount} {t('quests.questionsUnit')}
            </span>
            <span aria-hidden="true">·</span>
            <span>{durationText}</span>
            {showBestScore && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  id={`quest-status-score-${level.id}`}
                  className="font-bold text-ink dark:text-slate-100"
                >
                  {t('quests.bestScoreLabel', { score: highestScore })}
                </span>
              </>
            )}
          </p>
        </div>

        {/* Mode Action Buttons Row: Luyện / Hoàn hảo / Thi (Single row on mobile, min-h 44px) */}
        <div
          id={`quest-modes-row-${level.id}`}
          className={`pt-3 border-t ${levelTheme.divider} flex flex-row items-center gap-1.5 sm:gap-2 w-full`}
        >
          {visibleModes.map((mode) => {
            const isPrimary = mode === primaryMode;
            const isThisModeStarting = isStarting && (startingMode === mode || !startingMode);

            const modeLabel =
              mode === 'train'
                ? t('quests.modeBtnTrain')
                : mode === 'test'
                ? t('quests.modeBtnTest')
                : t('quests.modeBtnPerfect');

            const ModeIcon = mode === 'train' ? BookOpen : mode === 'test' ? Award : Zap;

            return (
              <button
                key={mode}
                type="button"
                id={`quest-mode-btn-${mode}-${level.id}`}
                disabled={isStarting}
                onClick={() => handleModeClick(mode)}
                className={`flex-1 min-w-0 min-h-[44px] h-11 px-2.5 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all duration-200 motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:opacity-60 disabled:cursor-not-allowed ${
                  isPrimary ? levelTheme.primaryBtn : levelTheme.secondaryBtn
                }`}
              >
                {isThisModeStarting ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <ModeIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{modeLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}
