/**
 * @file QuestCard.tsx
 * @description Renders an individual quest/test card for the user dashboard.
 * Separated from QuestsListClient to adhere to Clean Code principles and 
 * standardize semantic design tokens.
 */
import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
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
  const levelNum = String(index + 1).padStart(2, '0');
  const modes: string[] = (Array.isArray(level.allowedModes) && level.allowedModes.length > 0)
    ? level.allowedModes
    : ['test', 'train'];
  
  const isDualMode = modes.length > 1;
  const categoryTheme = getCategoryTheme(level.category);
  const CategoryIcon = categoryTheme.icon;

  return (
    <div
      id={`quest-card-${level.id}`}
      className="bg-white rounded-3xl border border-slate-200/90 p-7 flex flex-col hover:border-indigo-300 hover:shadow-md transition-all duration-200 relative overflow-hidden group shadow-xs"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-warning/10 rounded-bl-[100px] pointer-events-none transition-transform group-hover:scale-110"></div>
      
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className={`w-12 h-12 rounded-2xl ${categoryTheme.lightBg} flex items-center justify-center shadow-sm`}>
          <CategoryIcon className="w-6 h-6" />
        </div>
        
        <div className="flex items-center gap-2">
          {level.createdBy && userId && String(level.createdBy) === String(userId) ? (
            <span className="px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
              ✨ {t('quests.yourTest')}
            </span>
          ) : userRole === 'admin' ? (
            <span className="px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
              🛡️ Admin
            </span>
          ) : (
            <span className="px-2.5 py-1 bg-warning/10 text-warning border border-warning/30 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
              🔒 {t('quests.assignedToYou')}
            </span>
          )}
          
          {isDualMode ? (
            <span className="px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-warning" />
              {t('quests.dualModeBadge')}
            </span>
          ) : (
            <span className="px-2.5 py-1 bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold rounded-full uppercase tracking-wider">
              {modes[0] === 'train' ? t('quests.trainModeOnly') : t('quests.testModeOnly')}
            </span>
          )}
          
          <span className="px-3 py-1 bg-warning/10 text-warning border border-warning/30 text-xs font-black rounded-full uppercase tracking-wider">
            Level {levelNum}
          </span>
        </div>
      </div>
      
      <h2 className="text-xl font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
        {level.name}
      </h2>
      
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
          <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
            ⏱ {level.duration}
          </span>
        )}
        {level.passingThreshold !== undefined && (
          <span className="text-xs font-semibold text-success bg-success/10 px-2.5 py-1 rounded-lg">
            {t('quests.passThreshold')}: {level.passingThreshold}%
          </span>
        )}
      </div>
      
      {/* Category tag stats */}
      {level.stats && level.stats.length > 0 && (
        <div className="grid grid-cols-2 gap-2 mb-6 mt-1">
          {level.stats.map((stat: any) => (
            <div 
              key={stat.name} 
              className="flex justify-between items-center text-xs p-2 rounded-xl bg-slate-50 border border-slate-100"
            >
              <span className="text-slate-600 font-medium truncate pr-2" title={stat.name}>
                {stat.name}
              </span>
              <span className="font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded text-[11px]">
                {stat.count}
              </span>
            </div>
          ))}
        </div>
      )}
      
      <div className="mt-auto pt-5 border-t border-slate-100 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">
          {isDualMode ? t('quests.dualModes') : t('quests.analytics')}
        </span>
        <button
          type="button"
          id={`start-quest-btn-${level.id}`}
          disabled={isStarting}
          onClick={() => onStart(level)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-primary-foreground text-xs font-bold rounded-xl shadow-sm transition-colors cursor-pointer ${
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
