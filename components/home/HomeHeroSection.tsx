'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Compass,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  GraduationCap,
  Layers,
  Zap
} from 'lucide-react';
import { ScrollAnimation } from './ScrollAnimation';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function HomeHeroSection() {
  const { t } = useLanguage();

  return (
    <section className="relative w-full rounded-3xl overflow-hidden border border-slate-200/80 shadow-xl bg-slate-950 mb-12 sm:mb-16">
      {/* Background Image with Dark Mesh & Gradient Overlays */}
      <div className="absolute inset-0 z-0">
        <Image
          src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1600&auto=format&fit=crop"
          alt="Digital Skills & Interactive Learning Assessment"
          fill
          priority
          sizes="(max-width: 1280px) 100vw, 1280px"
          className="object-cover opacity-25 scale-105"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-indigo-950/95 via-slate-950/90 to-indigo-900/80" />
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-14 sm:py-20 lg:py-24 flex flex-col items-center text-center">
        {/* Eyebrow Pill */}
        <ScrollAnimation animation="fade-down" delay={0.1}>
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-indigo-200 text-xs font-bold uppercase tracking-wider mb-6 shadow-sm">
            <span className="flex h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>{t('home.heroBadge')}</span>
          </div>
        </ScrollAnimation>

        {/* Main Headline */}
        <ScrollAnimation animation="fade-up" delay={0.2}>
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.15] max-w-4xl mb-6">
            {t('home.heroHeadline1')}{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-200 to-indigo-200">
              {t('home.heroHeadlineHighlight')}
            </span>{' '}
            {t('home.heroHeadline2')}
          </h1>
        </ScrollAnimation>

        {/* Subtitle */}
        <ScrollAnimation animation="fade-up" delay={0.3}>
          <p className="text-slate-300 text-base sm:text-lg lg:text-xl font-normal leading-relaxed max-w-2xl mb-10">
            {t('home.heroSubtitle')}
          </p>
        </ScrollAnimation>

        {/* Call to Actions */}
        <ScrollAnimation animation="zoom-in" delay={0.4}>
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto mb-12">
            <Link
              href="/quests"
              id="hero-start-quests-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-base rounded-2xl shadow-lg shadow-amber-500/25 hover:shadow-amber-500/35 transition-all cursor-pointer hover:-translate-y-0.5 active:translate-y-0"
            >
              <Compass className="w-5 h-5 text-slate-950" />
              <span>{t('home.exploreQuestsBtn')}</span>
              <ArrowRight className="w-5 h-5 ml-0.5" />
            </Link>

            <Link
              href="/educator"
              id="hero-educator-portal-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-4 bg-white/10 hover:bg-white/15 text-white font-bold text-base rounded-2xl border border-white/20 hover:border-white/30 backdrop-blur-md transition-all cursor-pointer hover:-translate-y-0.5"
            >
              <GraduationCap className="w-5 h-5 text-indigo-300" />
              <span>{t('home.educatorStudioBtn')}</span>
            </Link>
          </div>
        </ScrollAnimation>

        {/* Trust Badges & Stats */}
        <ScrollAnimation animation="fade-up" delay={0.5} className="w-full">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-4 border-t border-white/10 w-full max-w-4xl text-left">
            <div className="bg-white/5 backdrop-blur-xs border border-white/10 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <p className="text-white font-black text-lg sm:text-xl leading-none">{t('home.statTypes')}</p>
                <p className="text-indigo-200/80 text-xs font-medium mt-1">{t('home.statTypesDesc')}</p>
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xs border border-white/10 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-white font-black text-lg sm:text-xl leading-none">{t('home.statGrading')}</p>
                <p className="text-indigo-200/80 text-xs font-medium mt-1">{t('home.statGradingDesc')}</p>
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xs border border-white/10 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-white font-black text-lg sm:text-xl leading-none">{t('home.statModes')}</p>
                <p className="text-indigo-200/80 text-xs font-medium mt-1">{t('home.statModesDesc')}</p>
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xs border border-white/10 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300 shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <p className="text-white font-black text-lg sm:text-xl leading-none">{t('home.statFramework')}</p>
                <p className="text-indigo-200/80 text-xs font-medium mt-1">{t('home.statFrameworkDesc')}</p>
              </div>
            </div>
          </div>
        </ScrollAnimation>
      </div>
    </section>
  );
}
