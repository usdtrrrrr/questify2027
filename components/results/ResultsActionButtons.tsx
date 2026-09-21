'use client';

import Link from 'next/link';
import { Compass, RotateCcw, Home, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface ResultsActionButtonsProps {
  testId?: string;
  levelId?: string;
}

export function ResultsActionButtons({ testId, levelId }: ResultsActionButtonsProps) {
  const activeTestId = testId || levelId;
  const { t, locale } = useLanguage();

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 pb-12 border-t border-slate-200/80" id="results-action-buttons">
      <Link 
        href="/"
        id="return-home-btn"
        className="w-full sm:w-auto px-5 py-3 bg-white text-slate-700 border border-slate-200/90 font-bold text-xs rounded-2xl hover:bg-slate-50 transition-colors shadow-2xs flex items-center justify-center gap-2 cursor-pointer"
      >
        <Home className="w-4 h-4 text-slate-500" />
        <span>{t('results.returnHome')}</span>
      </Link>

      <div className="flex items-center gap-3 w-full sm:w-auto">
        {activeTestId && (
          <Link
            href={`/quest/${activeTestId}`}
            id="retake-quest-bottom-btn"
            className="flex-1 sm:flex-none px-5 py-3 bg-white text-indigo-600 border border-indigo-200 font-bold text-xs rounded-2xl hover:bg-indigo-50 transition-colors shadow-2xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{locale === 'vi' ? 'Làm lại bài này' : 'Retake Quest'}</span>
          </Link>
        )}

        <Link 
          href="/quests"
          id="explore-more-quests-btn"
          className="flex-1 sm:flex-none px-6 py-3 bg-indigo-600 text-white font-bold text-xs rounded-2xl hover:bg-indigo-700 transition-all shadow-sm shadow-indigo-500/20 flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>{t('results.exploreMore')}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
