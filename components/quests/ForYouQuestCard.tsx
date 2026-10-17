// components/quests/ForYouQuestCard.tsx — Flat card for the "Dành cho bạn" tab on /quests
'use client';

import React from 'react';
import { ArrowRight, Clock, Lock, CheckCircle2, Circle, Trophy, BookOpen, Award, Zap, EyeOff } from 'lucide-react';
import type { LevelSummary } from '@/lib/repository';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface ForYouQuestCardProps {
  level: LevelSummary;
  isGuest?: boolean;
  isStarting: boolean;
  onStart: (level: LevelSummary) => void;
  onOpenCodeModal?: () => void;
}

export function ForYouQuestCard({
  level,
  isGuest = false,
  isStarting,
  onStart,
  onOpenCodeModal
}: ForYouQuestCardProps): React.ReactElement {
  const { t } = useLanguage();

  const rawModes: string[] =
    isGuest
      ? ['train']
      : Array.isArray(level.allowedModes) && level.allowedModes.length > 0
      ? level.allowedModes
      : ['test', 'train'];

  const isCompleted = level.attemptStatus === 'completed';
  const highestScore = typeof level.highestScore === 'number' ? level.highestScore : null;
  const requiresCode = Boolean(level.requiresCode);
  const levelLabel = level.levelLabel || level.testCategory || t('quests.categoryOther');
  const isDraft = level.isPublished === false;

  const handleCardAction = () => {
    if (requiresCode && onOpenCodeModal) {
      onOpenCodeModal();
      return;
    }
    onStart(level);
  };

  return (
    <div
      id={`for-you-quest-card-${level.id}`}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 flex flex-col justify-between gap-3.5 hover:border-primary/40 hover:shadow-md transition-all shadow-xs"
    >
      <div>
        {/* Top Row: Level Badge + Completion Status + Lock/Draft */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800 text-[11px] font-bold">
              {levelLabel}
            </span>

            {isDraft && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                <EyeOff className="w-3 h-3 text-amber-600" />
                <span>{t('quests.draftBadge')}</span>
              </span>
            )}

            {requiresCode && (
              <span
                id={`for-you-lock-badge-${level.id}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold"
              >
                <Lock className="w-3 h-3 text-rose-600" />
                <span>{t('quests.requiresCodeBadge')}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {isCompleted ? (
              <span
                id={`for-you-status-completed-${level.id}`}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold"
              >
                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>{t('quests.statusCompleted')}</span>
              </span>
            ) : (
              <span
                id={`for-you-status-not-started-${level.id}`}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold"
              >
                <Circle className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                <span>{t('quests.statusNotStarted')}</span>
              </span>
            )}
          </div>
        </div>

        {/* Title */}
        <h3 className="text-base sm:text-lg font-black text-ink dark:text-slate-100 leading-snug line-clamp-2 mb-3">
          {level.name}
        </h3>

        {/* Meta Row: Question Count, Duration, Highest Score */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300 mb-3">
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold">
            {level.questionCount} {t('quests.questions')}
          </span>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{level.duration || '40m'}</span>
          </span>

          {highestScore !== null && (
            <span
              id={`for-you-best-score-${level.id}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200/80 font-bold"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>{t('quests.bestScoreLabel', { score: highestScore })}</span>
            </span>
          )}
        </div>
      </div>

      {/* Bottom Row: Allowed Modes + Action Button */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {rawModes.includes('train') && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-bold">
              <BookOpen className="w-3 h-3" />
              <span>{t('quests.modeTrainShort')}</span>
            </span>
          )}
          {!isGuest && rawModes.includes('test') && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-[11px] font-bold">
              <Award className="w-3 h-3" />
              <span>{t('quests.modeTestShort')}</span>
            </span>
          )}
          {!isGuest && rawModes.includes('perfect') && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200/80 text-[11px] font-bold">
              <Zap className="w-3 h-3" />
              <span>{t('quests.modePerfectShort')}</span>
            </span>
          )}
        </div>

        <button
          type="button"
          id={`for-you-start-btn-${level.id}`}
          disabled={isStarting}
          onClick={handleCardAction}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white shadow-xs transition-all cursor-pointer shrink-0 ${
            isStarting
              ? 'bg-primary/50 cursor-not-allowed'
              : 'bg-primary hover:bg-primary/90 active:scale-95'
          }`}
        >
          {requiresCode ? (
            <>
              <Lock className="w-3.5 h-3.5" />
              <span>{t('quests.enterAccessCodeBtn')}</span>
            </>
          ) : isStarting ? (
            <span>{t('common.loading')}</span>
          ) : (
            <>
              <span>{isCompleted ? t('quests.retake') : t('quests.startTest')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
