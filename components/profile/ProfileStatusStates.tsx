'use client';

import Link from 'next/link';
import { Lock, ArrowRight, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function ProfileLoadingState() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4" id="profile-loading-screen">
      <div className="flex flex-col items-center gap-3 bg-card p-8 rounded-3xl shadow-sm border border-border">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-sm font-bold text-muted-foreground">{t('profile.loading')}</p>
      </div>
    </div>
  );
}

export function ProfileAuthRequiredState() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4" id="profile-auth-required">
      <div className="max-w-md w-full bg-card rounded-3xl p-8 border border-border shadow-sm text-center">
        <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-4 font-black">
          <Lock className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-black text-foreground mb-2">{t('profile.authRequiredTitle')}</h1>
        <p className="text-sm text-muted-foreground mb-6">
          {t('profile.authRequiredDesc')}
        </p>
        <Link
          href="/signin?callbackUrl=/profile"
          id="profile-signin-btn"
          className="inline-flex items-center justify-center gap-2 w-full py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm rounded-xl shadow-sm transition-colors cursor-pointer"
        >
          <span>{t('profile.signInBtn')}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

interface ProfileFeedbackBannersProps {
  successMessage: string | null;
  errorMessage: string | null;
}

export function ProfileFeedbackBanners({ successMessage, errorMessage }: ProfileFeedbackBannersProps) {
  return (
    <>
      {successMessage && (
        <div 
          id="profile-success-banner"
          className="mb-6 p-4 rounded-2xl bg-success/10 border border-success/20 text-success flex items-center gap-3 animate-in fade-in duration-200"
        >
          <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
          <div className="text-sm font-bold">{successMessage}</div>
        </div>
      )}

      {errorMessage && (
        <div 
          id="profile-error-banner"
          className="mb-6 p-4 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive flex items-center gap-3 animate-in fade-in duration-200"
        >
          <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
          <div className="text-sm font-bold">{errorMessage}</div>
        </div>
      )}
    </>
  );
}

export function ProfileOverviewHistoryCard() {
  const { t, locale } = useLanguage();

  return (
    <div 
      className="p-6 rounded-3xl bg-card border border-border shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      id="profile-history-cta-card"
    >
      <div className="space-y-1">
        <h2 className="text-base sm:text-lg font-bold text-foreground">
          {locale === 'vi' ? 'Lịch sử học tập' : 'Learning History'}
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground">
          {t('profile.learningActivityDesc') || (locale === 'vi' ? 'Xem lại toàn bộ kết quả bài kiểm tra và tiến độ luyện tập của bạn.' : 'Review all your past assessment attempts, scores, and practice progress.')}
        </p>
      </div>
      <Link
        href="/results/history"
        id="profile-overview-history-link"
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-bold rounded-xl shadow-sm transition-colors cursor-pointer whitespace-nowrap"
      >
        <span>{t('history.title')}</span>
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}
