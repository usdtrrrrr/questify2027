/**
 * @file QuestCard.tsx
 * @description Renders an individual quest/test card for the user dashboard.
 * Separated from QuestsListClient to adhere to Clean Code principles and 
 * standardize semantic design tokens.
 */
import React from 'react';
import { ArrowRight, Sparkles, Hash, ShieldCheck, Lock, Clock } from 'lucide-react';
import { getCategoryTheme } from '@/lib/utils/category-theme';
import { LevelSummary } from '@/lib/repository';

export interface QuestCardProps {
  level: LevelSummary;
  userId: string | null;
  userRole?: string;
  onStart: (level: LevelSummary) => void;
  isStarting: boolean;
  t: (key: string) => string;
  index: number;
}

export function QuestCard({
  level,
  userId,
  userRole = 'user',
  onStart,
  isStarting,
  t,
  index
}: QuestCardProps) {
  const modes: string[] = (Array.isArray(level.allowedModes) && level.allowedModes.length > 0)
    ? level.allowedModes
    : ['test', 'train'];
  
  const isDualMode = modes.length > 1;
  const categoryTheme = getCategoryTheme(level.category);

  return (
    <div
      id={`quest-card-${level.id}`}
      className="bg-white rounded-3xl border border-slate-200/90 p-7 flex flex-col hover:border-indigo-300 hover:shadow-md transition-all duration-200 relative overflow-hidden group shadow-xs"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-warning/10 rounded-bl-[100px] pointer-events-none transition-transform group-hover:scale-110"></div>
      
      <div className="flex flex-wrap items-center justify-end gap-2 mb-4">
        {level.createdBy && userId && String(level.createdBy) === String(userId) ? (
          <span className="px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-primary" />
            <span>{t('quests.yourTest')}</span>
          </span>
        ) : userRole === 'admin' ? (
          <span className="px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="w-3 h-3 text-primary" />
            <span>Admin</span>
          </span>
        ) : (
          <span className="px-2.5 py-1 bg-warning/10 text-warning border border-warning/30 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-warning" />
            <span>{t('quests.assignedToYou')}</span>
          </span>
        )}
        
        {isDualMode ? (
          <span className="px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-warning" />
            {t('quests.dualModeBadge')}
          </span>
        ) : (
          <span className="px-2.5 py-1 bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold rounded-full uppercase tracking-wider">
            {modes[0] === 'train'
              ? t('quests.trainModeOnly')
              : modes[0] === 'perfect'
              ? t('quests.perfectModeOnly')
              : t('quests.testModeOnly')}
          </span>
        )}
      </div>
      
      <h2 className="text-xl font-bold text-ink mb-2 group-hover:text-primary transition-colors">
        {level.name}
      </h2>

      {Array.isArray(level.tags) && level.tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          {level.tags.map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-md text-[10px] font-bold uppercase tracking-wider whitespace-nowrap flex items-center gap-1"
            >
              <Hash className="w-3 h-3" />
              <span>{tag}</span>
            </span>
          ))}
        </div>
      )}
      
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {level.category && (
          <span className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${categoryTheme.badge}`}>
            {level.category}
          </span>
        )}
        <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
          {level.questionCount} {t('quests.questions')}
        </span>
        {level.difficulty && (
          <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg uppercase tracking-wide">
            {level.difficulty}
          </span>
        )}
        {level.duration && (
          <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-500" />
            <span>{level.duration}</span>
          </span>
        )}
        {level.passingThreshold !== undefined && (
          <span className="text-xs font-semibold text-success bg-success/10 px-2.5 py-1 rounded-lg">
            {t('quests.passThreshold')}: {level.passingThreshold}%
          </span>
        )}
      </div>
      
      <div className="mt-auto pt-5 border-t border-slate-100 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">
          {isDualMode ? t('quests.dualModes') : t('quests.analytics')}
        </span>
        <button
          type="button"
          id={`start-quest-btn-${level.id}`}
          disabled={isStarting}
          onClick={() => onStart(level)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-white text-xs font-bold rounded-xl shadow-sm transition-colors cursor-pointer ${
            isStarting
              ? 'bg-primary/50 cursor-not-allowed'
              : 'bg-primary hover:bg-primary/90'
          }`}
        >
          {isStarting ? (
            <>{t('common.loading')}</>
          ) : (
            <>{t('quests.startQuestBtn')} <ArrowRight className="w-3.5 h-3.5" /></>
          )}
        </button>
      </div>
    </div>
  );
}
