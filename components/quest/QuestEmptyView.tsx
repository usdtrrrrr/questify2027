// components/quest/QuestEmptyView.tsx — Empty questions state view
'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function QuestEmptyView() {
  const { t } = useLanguage();

  return (
    <div className="w-full max-w-4xl mx-auto self-center flex flex-col">
      <div className="p-8 text-center bg-white rounded-3xl border border-slate-200/90 shadow-xs">
        <p className="text-slate-600 font-medium">{t('quests.noTestsFound')}</p>
      </div>
      <Link
        href="/quests"
        className="mt-8 self-center px-6 py-3 bg-primary/10 text-primary font-bold rounded-xl hover:bg-primary/20 transition-colors cursor-pointer"
      >
        ← {t('questRunner.backToQuests')}
      </Link>
    </div>
  );
}
