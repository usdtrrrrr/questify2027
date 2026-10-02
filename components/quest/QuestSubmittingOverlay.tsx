// components/quest/QuestSubmittingOverlay.tsx — Loading overlay during final quest submission
'use client';

import React from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface QuestSubmittingOverlayProps {
  submitting: boolean;
}

export function QuestSubmittingOverlay({ submitting }: QuestSubmittingOverlayProps) {
  const { t } = useLanguage();

  if (!submitting) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-4 bg-ink/60 backdrop-blur-sm animate-in fade-in duration-200"
      id="quest-submitting-overlay"
    >
      <div className="w-12 h-12 rounded-full border-4 border-white/30 border-t-white animate-spin" />
      <p className="text-white font-bold text-sm">{t('questRunner.submittingBtn')}</p>
    </div>
  );
}
