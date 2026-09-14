'use client';

import { useLanguage } from '@/lib/i18n/LanguageContext';

interface ResultsHeaderProps {
  totalScore: number;
  maxPossibleScore: number;
}

export function ResultsHeader({ totalScore, maxPossibleScore }: ResultsHeaderProps) {
  const { t } = useLanguage();
  const percentage = maxPossibleScore > 0 ? Math.round((totalScore / maxPossibleScore) * 100) : 0;

  return (
    <div 
      id="results-header-card" 
      className="bg-card rounded-[2rem] border-4 border-border p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden shadow-sm"
    >
      <div className="absolute -top-10 -right-10 w-48 h-48 bg-warning rounded-full opacity-10 pointer-events-none" />
      
      <div className="flex flex-col gap-2 relative z-10 text-center md:text-left">
        <h2 className="text-3xl sm:text-4xl font-black text-foreground" id="results-header-title">
          {t('results.header')}
        </h2>
        <p className="text-primary font-bold text-base sm:text-lg" id="results-header-subtitle">
          {t('results.subtitle')}
        </p>
      </div>

      <div className="flex items-center gap-6 relative z-10" id="results-score-summary">
        <div className="flex flex-col items-center md:items-end">
          <div className="text-5xl sm:text-6xl font-black text-foreground tracking-tight" id="results-percentage-display">
            {percentage}%
          </div>
          <div className="text-muted-foreground font-bold text-sm sm:text-base mt-1" id="results-points-display">
            {totalScore} / {maxPossibleScore} {t('results.pointsLabel')}
          </div>
        </div>
      </div>
    </div>
  );
}
