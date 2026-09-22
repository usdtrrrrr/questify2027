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
import { QuickSignInCard } from './QuickSignInCard';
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
        <div className="absolute inset-0 bg-gradient-to-tr from-primary/95 via-ink/90 to-primary/80" />
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-accent/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-6 py-12 sm:py-16 lg:py-20 flex flex-col">
        {/* Main Grid: Headline & CTAs on Left, Quick Sign-In on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-12">
          {/* Left Column: Headlines & Action buttons */}
          <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left">
            {/* Eyebrow Pill */}
            <ScrollAnimation animation="fade-down" delay={0.1}>
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/80 text-xs font-bold uppercase tracking-wider mb-6 shadow-sm">
                <span className="flex h-2 w-2 rounded-full bg-accent animate-pulse" />
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                <span>{t('home.heroBadge')}</span>
              </div>
            </ScrollAnimation>

            {/* Main Headline */}
            <ScrollAnimation animation="fade-up" delay={0.2}>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.15] mb-6">
                {t('home.heroHeadline1')}{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent via-accent/80 to-white/80">
                  {t('home.heroHeadlineHighlight')}
                </span>{' '}
                {t('home.heroHeadline2')}
              </h1>
            </ScrollAnimation>

            {/* Subtitle */}
            <ScrollAnimation animation="fade-up" delay={0.3}>
              <p className="text-slate-300 text-sm sm:text-base lg:text-lg font-normal leading-relaxed max-w-2xl mb-8">
                {t('home.heroSubtitle')}
              </p>
            </ScrollAnimation>

            {/* Call to Actions */}
            <ScrollAnimation animation="zoom-in" delay={0.4}>
              <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
                <Link
                  href="/quests"
                  id="hero-start-quests-btn"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-7 py-3.5 bg-accent hover:bg-accent/90 text-ink font-black text-base rounded-2xl shadow-lg shadow-accent/25 hover:shadow-accent/35 transition-all cursor-pointer hover:-translate-y-0.5 active:translate-y-0"
                >
                  <Compass className="w-5 h-5 text-ink" />
                  <span>{t('home.exploreQuestsBtn')}</span>
                  <ArrowRight className="w-5 h-5 ml-0.5" />
                </Link>

                <Link
                  href="/educator"
                  id="hero-educator-portal-btn"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-white/10 hover:bg-white/15 text-white font-bold text-base rounded-2xl border border-white/20 hover:border-white/30 backdrop-blur-md transition-all cursor-pointer hover:-translate-y-0.5"
                >
                  <GraduationCap className="w-5 h-5 text-white/80" />
                  <span>{t('home.educatorStudioBtn')}</span>
                </Link>
              </div>
            </ScrollAnimation>
          </div>

          {/* Right Column: Quick Sign-In Form Card */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto lg:max-w-none">
            <ScrollAnimation animation="zoom-in" delay={0.3}>
              <QuickSignInCard />
            </ScrollAnimation>
          </div>
        </div>

        {/* Trust Badges & Stats */}
        <ScrollAnimation animation="fade-up" delay={0.5} className="w-full">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-8 border-t border-white/10 w-full text-left">
            <div className="bg-white/5 backdrop-blur-xs border border-white/10 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <p className="text-white font-black text-lg sm:text-xl leading-none">{t('home.statTypes')}</p>
                <p className="text-white/60 text-xs font-medium mt-1">{t('home.statTypesDesc')}</p>
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xs border border-white/10 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center text-primary shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-white font-black text-lg sm:text-xl leading-none">{t('home.statGrading')}</p>
                <p className="text-white/60 text-xs font-medium mt-1">{t('home.statGradingDesc')}</p>
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xs border border-white/10 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-success/20 border border-success/30 flex items-center justify-center text-success shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-white font-black text-lg sm:text-xl leading-none">{t('home.statModes')}</p>
                <p className="text-white/60 text-xs font-medium mt-1">{t('home.statModesDesc')}</p>
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xs border border-white/10 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300 shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <p className="text-white font-black text-lg sm:text-xl leading-none">{t('home.statFramework')}</p>
                <p className="text-white/60 text-xs font-medium mt-1">{t('home.statFrameworkDesc')}</p>
              </div>
            </div>
          </div>
        </ScrollAnimation>
      </div>
    </section>
  );
}
