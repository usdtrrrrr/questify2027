// components/quests/QuestsPageHeader.tsx — Clean single-line page header for /quests with accessible count and admin badge
'use client';

import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface QuestsPageHeaderProps {
  accessibleCount: number;
  isAdminOrCreator: boolean;
}

export function QuestsPageHeader({
  accessibleCount,
  isAdminOrCreator
}: QuestsPageHeaderProps): React.ReactElement {
  const { t } = useLanguage();

  return (
    <div
      id="quests-page-header"
      className="flex flex-wrap items-center justify-between gap-3 pt-2 pb-1"
    >
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <h1
          id="quests-page-title"
          className="text-2xl sm:text-3xl font-black text-ink dark:text-slate-100 tracking-tight"
        >
          {t('quests.pageHeaderTitle')}
        </h1>
        <span
          id="quests-accessible-count-badge"
          className="px-3 py-1 rounded-full bg-primary/10 text-primary dark:bg-primary/20 border border-primary/20 text-xs sm:text-sm font-bold"
        >
          {t('quests.accessibleCountBadge', { count: accessibleCount })}
        </span>
      </div>

      {isAdminOrCreator && (
        <span
          id="quests-admin-mode-badge"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 text-xs font-bold"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>{t('quests.adminModeBadge')}</span>
        </span>
      )}
    </div>
  );
}
