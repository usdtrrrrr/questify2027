// components/quests/QuestListRow.tsx — Single-line quest list item for List View grouped by level
'use client';

import React from 'react';
import { Lock, BookOpen, Award, Zap, Loader2 } from 'lucide-react';
import {
  getQuestLevelTheme,
  resolveQuestAllowedModes
} from '@/lib/utils/category-theme';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import type { LevelSummary } from '@/lib/repository';
import type { QuestPlayMode } from '@/components/quests/QuestCard';

export interface QuestListRowProps {
  level: LevelSummary;
  userRole?: string;
  isGuest?: boolean;
  isStarting: boolean;
  startingMode?: QuestPlayMode | null;
  onStart: (level: LevelSummary, mode: QuestPlayMode) => void;
  onOpenCodeModal?: () => void;
}

export function QuestListRow({
  level,
  userRole = 'user',
  isGuest = false,
  isStarting,
  startingMode = null,
  onStart,
  onOpenCodeModal
}: QuestListRowProps): React.ReactElement {
  const { t } = useLanguage();

  const effectiveGuest = Boolean(isGuest || userRole === 'guest');

  const hasAccessCode = Boolean(
    level.accessCode || (Array.isArray(level.accessCodes) && level.accessCodes.length > 0)
  );
  const requiresCode = Boolean(level.requiresCode ?? (hasAccessCode && !level.isPublic));

  const levelTheme = getQuestLevelTheme(level);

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
    <div
      id={`quest-list-row-${level.id}`}
      className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 sm:py-3.5 bg-white dark:bg-slate-900 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors duration-200 motion-reduce:transition-none"
    >
      {/* Left: Title + Metadata + Optional Lock */}
      <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
        <div className="min-w-0 flex items-center gap-2">
          <h4 className="text-sm sm:text-base font-bold text-ink dark:text-slate-100 truncate">
            {level.name}
          </h4>

          {requiresCode && (
            <button
              type="button"
              id={`quest-row-lock-${level.id}`}
              onClick={() => onOpenCodeModal?.()}
              title={t('quests.requiresCodeBadge')}
              aria-label={t('quests.requiresCodeBadge')}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors cursor-pointer shrink-0"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">{t('quests.requiresCodeBadge')}</span>
            </button>
          )}
        </div>

        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5 shrink-0">
          <span>
            {level.questionCount} {t('quests.questionsUnit')}
          </span>
          <span aria-hidden="true">·</span>
          <span>{durationText}</span>
          {showBestScore && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-bold text-ink dark:text-slate-200">
                {t('quests.bestScoreLabel', { score: highestScore })}
              </span>
            </>
          )}
        </p>
      </div>

      {/* Right: Single-Row Mode Buttons (Luyện, Hoàn hảo, Thi) */}
      <div
        id={`quest-row-modes-${level.id}`}
        className="flex flex-row items-center gap-1.5 shrink-0 w-full sm:w-auto"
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
              id={`quest-row-mode-btn-${mode}-${level.id}`}
              disabled={isStarting}
              onClick={() => handleModeClick(mode)}
              className={`flex-1 sm:flex-initial min-h-[44px] sm:min-h-[36px] h-11 sm:h-9 px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all duration-200 motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:opacity-60 disabled:cursor-not-allowed ${
                isPrimary ? levelTheme.primaryBtn : levelTheme.secondaryBtn
              }`}
            >
              {isThisModeStarting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <ModeIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{modeLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
