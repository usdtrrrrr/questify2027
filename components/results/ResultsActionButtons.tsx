'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function ResultsActionButtons() {
  const { t } = useLanguage();

  return (
    <div className="flex flex-wrap justify-center gap-4 mt-8 mb-12" id="results-action-buttons">
      <Link 
        href="/quests"
        id="explore-more-quests-btn"
        className="px-8 py-4 bg-primary text-primary-foreground font-black rounded-2xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/30 flex items-center gap-2 cursor-pointer"
      >
        <span>{t('results.exploreMore')}</span> 
        <span className="text-xl">⚡</span>
      </Link>
      <Link 
        href="/"
        id="return-home-btn"
        className="px-8 py-4 bg-card text-primary border-2 border-border font-black rounded-2xl hover:bg-muted transition-colors flex items-center gap-2 cursor-pointer"
      >
        <span>{t('results.returnHome')}</span> 
        <span className="text-xl">🏠</span>
      </Link>
    </div>
  );
}
