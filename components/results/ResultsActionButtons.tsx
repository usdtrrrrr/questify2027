// components/results/ResultsActionButtons.tsx — Action buttons for Results page with mobile fixed bottom bar
'use client';

import React from 'react';
import Link from 'next/link';
import { RotateCcw, Home, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface ResultsActionButtonsProps {
  testId?: string;
}

export function ResultsActionButtons({ testId }: ResultsActionButtonsProps): React.ReactElement {
  const activeTestId = testId;
  const { t } = useLanguage();

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] shadow-lg sm:static sm:z-auto sm:bg-transparent sm:backdrop-blur-none sm:shadow-none sm:px-0 sm:pt-6 sm:pb-12 sm:border-t sm:border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4"
      id="results-action-buttons"
    >
      <Link
        href="/"
        id="return-home-btn"
        className="hidden sm:flex w-full sm:w-auto px-5 py-3 bg-white text-slate-700 border border-slate-200/90 font-bold text-xs rounded-2xl hover:bg-slate-50 transition-colors shadow-2xs items-center justify-center gap-2 cursor-pointer"
      >
        <Home className="w-4 h-4 text-slate-500" />
        <span>{t('results.returnHome')}</span>
      </Link>

      <div className="flex items-center gap-2.5 sm:gap-3 w-full sm:w-auto max-w-5xl mx-auto sm:mx-0">
        {activeTestId && (
          <Link
            href={`/quest/${activeTestId}`}
            id="retake-quest-bottom-btn"
            className="flex-1 sm:flex-none px-4 sm:px-5 py-3 bg-white text-indigo-600 border border-indigo-200 font-bold text-xs rounded-2xl hover:bg-indigo-50 transition-colors shadow-2xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>{t('results.retakeFull')}</span>
          </Link>
        )}

        <Link
          href="/quests"
          id="explore-more-quests-btn"
          className="flex-1 sm:flex-none px-5 sm:px-6 py-3 bg-indigo-600 text-white font-bold text-xs rounded-2xl hover:bg-indigo-700 transition-all shadow-sm shadow-indigo-500/20 flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>{t('results.exploreMore')}</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </Link>
      </div>
    </div>
  );
}
