'use client';

import Link from 'next/link';
import { Loader2, LogIn, RotateCcw, AlertTriangle, ScrollText, Zap } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function HistoryLoadingState() {
  const { t } = useLanguage();

  return (
    <div className="w-full max-w-5xl mx-auto py-16 flex flex-col items-center justify-center" id="history-loading-state">
      <Loader2 className="w-12 h-12 text-[#4F46E5] animate-spin mb-4" />
      <h2 className="text-xl font-bold text-[#1E1B4B]">{t('history.loading')}</h2>
      <p className="text-sm text-gray-500 mt-1">{t('history.retrieving')}</p>
    </div>
  );
}

export function HistoryUnauthenticatedState() {
  const { t } = useLanguage();

  return (
    <div className="w-full max-w-2xl mx-auto my-12 p-10 bg-white rounded-3xl border-2 border-indigo-100 shadow-xl text-center" id="history-auth-required">
      <div className="w-16 h-16 bg-indigo-50 text-[#4F46E5] rounded-2xl flex items-center justify-center mx-auto mb-4">
        <LogIn className="w-8 h-8" />
      </div>
      <h2 className="text-3xl font-black text-[#1E1B4B] mb-2">{t('history.signInRequired')}</h2>
      <p className="text-gray-600 mb-8 max-w-md mx-auto text-sm leading-relaxed">
        {t('history.signInRequiredDesc')}
      </p>
      <div className="flex justify-center gap-4">
        <Link
          href="/signin?callbackUrl=/results/history"
          className="px-6 py-3 bg-[#4F46E5] text-white font-bold rounded-xl hover:bg-[#4338CA] transition-colors shadow-md shadow-indigo-500/20"
        >
          {t('nav.signIn')}
        </Link>
        <Link
          href="/quests"
          className="px-6 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
        >
          {t('nav.quests')}
        </Link>
      </div>
    </div>
  );
}

interface HistoryErrorStateProps {
  error: string;
  onRetry: () => void;
}

export function HistoryErrorState({ error, onRetry }: HistoryErrorStateProps) {
  const { t } = useLanguage();

  return (
    <div className="w-full max-w-2xl mx-auto my-12 p-8 bg-white rounded-3xl border-2 border-red-200 text-center shadow-lg" id="history-error-state">
      <div className="w-14 h-14 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4 font-bold">
        <AlertTriangle className="w-7 h-7 text-red-500" />
      </div>
      <h2 className="text-2xl font-black text-[#1E1B4B] mb-2">{t('history.failedToLoad')}</h2>
      <p className="text-gray-600 mb-6 text-sm">{error}</p>
      <button
        type="button"
        onClick={onRetry}
        className="px-6 py-2.5 bg-[#4F46E5] text-white font-bold rounded-xl hover:bg-[#4338CA] transition-colors inline-flex items-center gap-2 cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
        {t('common.retry')}
      </button>
    </div>
  );
}

export function HistoryEmptyState() {
  const { t } = useLanguage();

  return (
    <div className="bg-white rounded-3xl border-2 border-gray-200 p-12 text-center max-w-xl mx-auto shadow-sm" id="history-empty-state">
      <div className="w-20 h-20 bg-indigo-50 text-[#4F46E5] rounded-full flex items-center justify-center mx-auto mb-5">
        <ScrollText className="w-9 h-9 text-[#4F46E5]" />
      </div>
      <h2 className="text-2xl font-black text-[#1E1B4B] mb-2">{t('history.noAttemptsYet')}</h2>
      <p className="text-gray-600 mb-6 text-sm leading-relaxed">
        {t('history.noAttemptsDesc')}
      </p>
      <Link
        href="/quests"
        className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold rounded-xl transition-all shadow-md shadow-indigo-500/20"
      >
        <span>{t('history.startFirstQuest')}</span>
        <Zap className="w-4 h-4" />
      </Link>
    </div>
  );
}
