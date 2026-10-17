// components/quests/QuestCard.tsx — Minimal and compact catalog test card for quests listing
import React from 'react';
import { ArrowRight, Sparkles, Hash, ShieldCheck, Lock, Clock } from 'lucide-react';
import { getCategoryTheme } from '@/lib/utils/category-theme';
import type { LevelSummary } from '@/lib/repository';

export interface QuestCardProps {
  level: LevelSummary;
  userId: string | null;
  userRole?: string;
  onStart: (level: LevelSummary) => void;
  isStarting: boolean;
  t: (key: string) => string;
  index: number;
}

/**
 * Deduplicate equivalent tags (e.g. Level 3 vs LV3) and cap display to max 3 items
 */
function getSanitizedTags(tags?: string[]): { displayTags: string[]; extraCount: number } {
  if (!Array.isArray(tags) || tags.length === 0) {
    return { displayTags: [], extraCount: 0 };
  }

  const seen = new Set<string>();
  const unique: string[] = [];

  for (const raw of tags) {
    const tag = raw.trim();
    if (!tag) continue;
    const norm = tag.toLowerCase().replace(/\s+/g, '');
    const altNorm = norm.replace(/^level/, 'lv').replace(/^lv/, 'level');
    if (!seen.has(norm) && !seen.has(altNorm)) {
      seen.add(norm);
      unique.push(tag);
    }
  }

  const MAX_TAGS = 3;
  return {
    displayTags: unique.slice(0, MAX_TAGS),
    extraCount: Math.max(0, unique.length - MAX_TAGS)
  };
}

export function QuestCard({
  level,
  userId,
  userRole = 'user',
  onStart,
  isStarting,
  t
}: QuestCardProps) {
  const modes: string[] = (Array.isArray(level.allowedModes) && level.allowedModes.length > 0)
    ? level.allowedModes
    : ['test', 'train'];
  
  const isDualMode = modes.length > 1;
  const categoryTheme = getCategoryTheme(level.category);
  const { displayTags, extraCount } = getSanitizedTags(level.tags);

  return (
    <div
      id={`quest-card-${level.id}`}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 flex flex-col hover:border-primary/40 dark:hover:border-primary/40 hover:shadow-md transition-all duration-150 relative overflow-hidden group shadow-xs"
    >
      {/* Top Row: Title + Badges in 1 compact header */}
      <div className="flex items-start justify-between gap-2.5 mb-2">
        <h2 className="text-base font-bold text-ink dark:text-slate-100 group-hover:text-primary transition-colors line-clamp-1 flex-1 leading-snug">
          {level.name}
        </h2>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
          {level.createdBy && userId && String(level.createdBy) === String(userId) ? (
            <span className="px-2 py-0.5 bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold rounded-md uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5 text-primary" />
              <span>{t('quests.yourTest')}</span>
            </span>
          ) : userRole === 'admin' ? (
            <span className="px-2 py-0.5 bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold rounded-md uppercase tracking-wider flex items-center gap-1">
              <ShieldCheck className="w-2.5 h-2.5 text-primary" />
              <span>{t('quests.adminBadge')}</span>
            </span>
          ) : (
            <span className="px-2 py-0.5 bg-warning/10 text-warning border border-warning/30 text-[10px] font-bold rounded-md uppercase tracking-wider flex items-center gap-1">
              <Lock className="w-2.5 h-2.5 text-warning" />
              <span>{t('quests.assignedToYou')}</span>
            </span>
          )}
          
          {isDualMode ? (
            <span className="px-2 py-0.5 bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold rounded-md uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5 text-warning" />
              <span>{t('quests.dualModeBadge')}</span>
            </span>
          ) : (
            <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[10px] font-bold rounded-md uppercase tracking-wider">
              {modes[0] === 'train'
                ? t('quests.trainModeOnly')
                : modes[0] === 'perfect'
                ? t('quests.perfectModeOnly')
                : t('quests.testModeOnly')}
            </span>
          )}
        </div>
      </div>

      {/* Tags: Max 3 unique tags + extra indicator */}
      {displayTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 mb-2.5">
          {displayTags.map((tag) => (
            <span
              key={tag}
              className="px-1.5 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/50 rounded-md text-[10px] font-semibold uppercase tracking-tight whitespace-nowrap flex items-center gap-0.5"
            >
              <Hash className="w-2.5 h-2.5" />
              <span>{tag}</span>
            </span>
          ))}
          {extraCount > 0 && (
            <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-md text-[10px] font-bold">
              +{extraCount}
            </span>
          )}
        </div>
      )}
      
      {/* Info chips: Questions, Difficulty, Duration, Threshold */}
      <div className="flex flex-wrap items-center gap-1.5 mb-3 text-[11px]">
        {level.category && (
          <span className={`font-bold px-2 py-0.5 rounded-md border ${categoryTheme.badge}`}>
            {level.category}
          </span>
        )}
        <span className="font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
          {level.questionCount} {t('quests.questions')}
        </span>
        {level.difficulty && (
          <span className="font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md uppercase tracking-tight">
            {level.difficulty}
          </span>
        )}
        {level.duration && (
          <span className="font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
            <span>{level.duration}</span>
          </span>
        )}
        {level.passingThreshold !== undefined && (
          <span className="font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md">
            {t('quests.passThreshold')}: {level.passingThreshold}%
          </span>
        )}
      </div>
      
      {/* Footer: Compact Start button */}
      <div className="mt-auto pt-2.5 flex items-center justify-end">
        <button
          type="button"
          id={`start-quest-btn-${level.id}`}
          disabled={isStarting}
          onClick={() => onStart(level)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer ${
            isStarting
              ? 'bg-primary/50 cursor-not-allowed'
              : 'bg-primary hover:bg-primary/90 active:bg-primary/95'
          }`}
        >
          {isStarting ? (
            <>{t('common.loading')}</>
          ) : (
            <>{t('quests.startQuestBtn')} <ArrowRight className="w-3 h-3" /></>
          )}
        </button>
      </div>
    </div>
  );
}
