// components/home/HomeLandingView.tsx — Landing view for unauthenticated visitors on the home route
'use client';

import React from 'react';
import Link from 'next/link';
import { Compass, ShieldCheck, Sparkles, CheckCircle2, KeyRound, GraduationCap, School } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { RoleSelectionCards } from '@/components/home/RoleSelectionCards';
import { AccessCodeInput } from '@/components/quests/AccessCodeInput';

export function HomeLandingView(): React.ReactElement {
  const { t } = useLanguage();

  return (
    <div className="w-full max-w-6xl mx-auto self-center flex flex-col gap-8 pb-12" id="unauthenticated-home-page">
      <div className="bg-gradient-to-r from-ink via-primary/95 to-primary/80 rounded-3xl p-6 sm:p-10 lg:p-12 text-white relative overflow-hidden shadow-2xl border border-primary/40">
        <div className="absolute -top-16 -right-16 w-80 h-80 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-80 h-80 bg-accent/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left">
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-xs font-bold uppercase tracking-wider mb-6 shadow-sm">
              <Compass className="w-3.5 h-3.5 text-accent" />
              <span>{t('home.heroBadge')}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.15] mb-5" id="please-login-title">
              {t('home.heroTitle')}
            </h1>

            <p className="text-white/80 text-sm sm:text-base lg:text-lg leading-relaxed mb-6 max-w-xl">
              {t('home.heroSubtitle')}
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 w-full sm:w-auto mb-6">
              <Link
                href="/student-login"
                id="hero-student-btn"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 bg-accent hover:bg-accent/90 text-ink font-black text-sm sm:text-base rounded-2xl shadow-xl hover:shadow-accent/25 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              >
                <GraduationCap className="w-5 h-5 text-ink shrink-0" />
                <span>{t('quests.studentLoginBtn')}</span>
              </Link>
              <Link
                href="/login"
                id="hero-teacher-admin-btn"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white font-bold text-sm sm:text-base rounded-2xl border border-white/25 hover:border-white/40 transition-all cursor-pointer"
              >
                <School className="w-5 h-5 text-accent shrink-0" />
                <span>{t('quests.teacherAdminLoginBtn')}</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs text-white/70">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-accent" /> {t('quests.accountAccess')}
              </span>
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-accent" /> {t('quests.dualModes')}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 w-full max-w-md mx-auto lg:max-w-none">
            <RoleSelectionCards />
          </div>
        </div>
      </div>

      <div
        id="hero-access-code-bar"
        className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-md transition-all"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary dark:bg-primary/20 flex items-center justify-center shrink-0 border border-primary/20 shadow-xs">
              <KeyRound className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-ink dark:text-slate-100 flex items-center gap-2">
                {t('quests.haveAccessCodeTitle')}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {t('quests.haveAccessCodeSubtitle')}
              </p>
            </div>
          </div>

          <div className="w-full lg:w-auto lg:min-w-[360px]">
            <AccessCodeInput />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 shadow-sm flex flex-col gap-2">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-1">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-ink dark:text-slate-100 text-base">{t('quests.accountAccess')}</h3>
          <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
            {t('quests.accountAccessDesc')}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 shadow-sm flex flex-col gap-2">
          <div className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center mb-1">
            <Sparkles className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-ink dark:text-slate-100 text-base">{t('quests.dualModes')}</h3>
          <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
            {t('quests.dualModesDesc')}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 shadow-sm flex flex-col gap-2">
          <div className="w-10 h-10 rounded-xl bg-success/10 text-success flex items-center justify-center mb-1">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-ink dark:text-slate-100 text-base">{t('quests.analytics')}</h3>
          <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
            {t('quests.analyticsDesc')}
          </p>
        </div>
      </div>
    </div>
  );
}
