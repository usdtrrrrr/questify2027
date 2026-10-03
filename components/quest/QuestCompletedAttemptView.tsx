// components/quest/QuestCompletedAttemptView.tsx — Screen shown when navigating to an already completed quest attempt
'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface QuestCompletedAttemptViewProps {
  testId: string;
  testTitle?: string;
  resultId?: string | null;
  attemptId?: string | null;
}

export function QuestCompletedAttemptView({
  resultId,
  attemptId
}: QuestCompletedAttemptViewProps) {
  const { t } = useLanguage();
  const targetResultParam = resultId || attemptId;
  const resultsHref = targetResultParam ? `/results?id=${encodeURIComponent(targetResultParam)}` : '/results';

  return (
    <div className="w-full max-w-2xl mx-auto self-center flex flex-col my-auto py-12 px-4" id="completed-attempt-container">
      <div className="p-8 sm:p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-sm flex flex-col items-center" id="completed-attempt-card">
        <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mb-6 shadow-xs border border-emerald-100">
          <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
        </div>

        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mb-3" id="completed-attempt-heading">
          {t('questRunner.completedAttemptTitle')}
        </h2>

        <p className="text-slate-600 font-medium text-sm sm:text-base max-w-md mx-auto mb-8 leading-relaxed" id="completed-attempt-description">
          {t('questRunner.completedAttemptDesc')}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 w-full sm:w-auto">
          <Link
            href={resultsHref}
            id="completed-attempt-view-results-btn"
            className="w-full sm:w-auto px-7 py-3.5 bg-primary text-white font-bold rounded-2xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{t('questRunner.viewResultsBtn')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="/quests"
            id="completed-attempt-back-btn"
            className="w-full sm:w-auto px-7 py-3.5 bg-slate-100 text-slate-700 font-bold rounded-2xl hover:bg-slate-200 transition-colors flex items-center justify-center cursor-pointer"
          >
            ← {t('questRunner.backToQuestsBtn')}
          </Link>
        </div>
      </div>
    </div>
  );
}
