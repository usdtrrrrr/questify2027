// components/quests/QuestCard.tsx — Shared level-tinted test card for "Dành cho bạn" and "Theo cấp độ" tabs
'use client';

import React from 'react';
import { Lock, EyeOff, BookOpen, Award, Zap, Loader2 } from 'lucide-react';
import { getQuestLevelTheme } from '@/lib/utils/category-theme';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import type { LevelSummary } from '@/lib/repository';

export type QuestPlayMode = 'train' | 'test' | 'perfect';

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
  userId = null,
  userRole = 'user',
  isGuest = false,
  isStarting,
  startingMode = null,
  onStart,
  onOpenCodeModal
}: QuestCardProps): React.ReactElement {
  const { t } = useLanguage();

  const effectiveGuest = Boolean(isGuest || userRole === 'guest');
  const isAdminOrCreator =
    !effectiveGuest &&
    (userRole === 'admin' ||
      (Boolean(userId) && Boolean(level.createdBy) && String(level.createdBy) === String(userId)));

  const isDraft = level.isPublished === false;
  const showDraftBadge = isDraft && isAdminOrCreator;

  const hasAccessCode = Boolean(
    level.accessCode || (Array.isArray(level.accessCodes) && level.accessCodes.length > 0)
  );
  const requiresCode = Boolean(level.requiresCode ?? (hasAccessCode && !level.isPublic));

  const levelTheme = getQuestLevelTheme(level);
  const chipLabel = levelTheme.canonicalLabel || t('quests.categoryOther');

  const isCompleted = level.attemptStatus === 'completed';
  const highestScore = typeof level.highestScore === 'number' ? level.highestScore : null;

  const statusOrScoreText =
    highestScore !== null
      ? t('quests.bestScoreLabel', { score: highestScore })
      : isCompleted
      ? t('quests.statusCompleted')
      : t('quests.statusNotStarted');

  const durationText = level.duration || `40 ${t('quests.minutes')}`;

  const rawModes: string[] =
    Array.isArray(level.allowedModes) && level.allowedModes.length > 0
      ? level.allowedModes
      : ['train', 'test'];

  const orderedAllowedModes: QuestPlayMode[] = effectiveGuest
    ? ['train']
    : (['train', 'test', 'perfect'] as const).filter((m) => rawModes.includes(m));

  const visibleModes: QuestPlayMode[] =
    orderedAllowedModes.length > 0 ? orderedAllowedModes : ['train'];

  const primaryMode: QuestPlayMode = visibleModes.includes('test')
    ? 'test'
    : visibleModes[0];

  const handleModeClick = (mode: QuestPlayMode) => {
    if (isStarting) return;
    onStart(level, mode);
  };

  return (
    <article
      id={`quest-card-${level.id}`}
      className={`rounded-2xl border ${levelTheme.cardSurface} ${levelTheme.cardBorder} p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-colors duration-150 shadow-2xs`}
    >
      <div className="space-y-2.5">
        {/* Top Row: Solid Level Chip + Lock Icon + Admin/Creator Draft Indicator */}
        <div className="flex items-center justify-between gap-2">
          <span
            id={`quest-level-chip-${level.id}`}
            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold tracking-tight whitespace-nowrap shrink-0 ${levelTheme.solidChip}`}
          >
            {chipLabel}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            {showDraftBadge && (
              <span
                id={`quest-draft-badge-${level.id}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-xs font-bold whitespace-nowrap"
              >
                <EyeOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t('quests.draftBadge')}</span>
              </span>
            )}

            {requiresCode && (
              <button
                type="button"
                id={`quest-lock-indicator-${level.id}`}
                onClick={() => onOpenCodeModal?.()}
                title={t('quests.requiresCodeBadge')}
                aria-label={t('quests.requiresCodeBadge')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/90 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                <span>{t('quests.requiresCodeBadge')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Quest Title */}
        <h3 className="text-base sm:text-lg font-bold text-ink dark:text-slate-50 leading-snug line-clamp-2">
          {level.name}
        </h3>

        {/* Unboxed Metadata Line: "số câu · thời gian · trạng thái/điểm cao nhất" */}
        <p
          id={`quest-meta-${level.id}`}
          className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-1 leading-normal"
        >
          <span>
            {level.questionCount} {t('quests.questionsUnit')}
          </span>
          <span aria-hidden="true">·</span>
          <span>{durationText}</span>
          <span aria-hidden="true">·</span>
          <span
            id={`quest-status-score-${level.id}`}
            className={
              highestScore !== null || isCompleted
                ? 'font-bold text-slate-900 dark:text-white'
                : 'text-slate-700 dark:text-slate-200'
            }
          >
            {statusOrScoreText}
          </span>
        </p>
      </div>

      {/* Mode Action Buttons Row: Luyện / Thi / Hoàn hảo (Single row on mobile, min-h 44px) */}
      <div
        id={`quest-modes-row-${level.id}`}
        className={`pt-3 border-t ${levelTheme.divider} flex flex-row items-center gap-2 w-full`}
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
              className={`flex-1 min-w-0 min-h-[44px] h-11 px-2.5 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:opacity-60 disabled:cursor-not-allowed ${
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
    </article>
  );
}
