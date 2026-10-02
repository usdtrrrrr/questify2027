// components/quest/QuestAccessErrorView.tsx — Access error and network failure state screen
'use client';

import React from 'react';
import Link from 'next/link';
import { Lock, WifiOff, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface QuestAccessErrorViewProps {
  testId: string;
  code: string | null;
  accessError: string;
  onRetry: () => void;
}

export function QuestAccessErrorView({
  testId,
  code,
  accessError,
  onRetry
}: QuestAccessErrorViewProps) {
  const { t } = useLanguage();
  const isLoginError = accessError.toLowerCase().includes('sign in') || accessError.toLowerCase().includes('log in');
  const isNetworkError = /network|failed to fetch|fetch failed/i.test(accessError);

  return (
    <div className="w-full max-w-4xl mx-auto self-center flex flex-col" id="access-restricted-container">
      <div className="p-8 text-center bg-white rounded-3xl border border-slate-200/90 shadow-xs" id="access-restricted-card">
        <div className="w-16 h-16 bg-danger/10 text-danger rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl font-black">
          {isNetworkError ? <WifiOff className="w-8 h-8 text-danger" /> : <Lock className="w-8 h-8 text-danger" />}
        </div>
        <h2 className="text-2xl font-black text-ink mb-2" id="access-restricted-heading">
          {isNetworkError
            ? t('questRunner.networkError')
            : isLoginError
            ? t('questRunner.authRequired')
            : t('questRunner.accessRestricted')}
        </h2>
        <p className="text-slate-600 font-medium max-w-md mx-auto mb-6" id="access-restricted-reason">
          {accessError.replace(/^Error:\s*/, '')}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4">
          {isNetworkError && (
            <button
              type="button"
              onClick={onRetry}
              className="flex items-center gap-2 px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-colors shadow-md cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              {t('questRunner.retryBtn')}
            </button>
          )}
          {isLoginError && (
            <Link
              href={`/signin?callbackUrl=${encodeURIComponent(`/quest/${testId}${code ? `?code=${code}` : ''}`)}`}
              id="access-restricted-signin-btn"
              className="px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-colors shadow-md"
            >
              {t('nav.signIn')}
            </Link>
          )}
          <Link
            href="/quests"
            id="access-restricted-back-btn"
            className="px-6 py-3 bg-primary/10 text-primary font-bold rounded-xl hover:bg-primary/20 transition-colors"
          >
            ← {t('questRunner.backToQuests')}
          </Link>
        </div>
      </div>
    </div>
  );
}
