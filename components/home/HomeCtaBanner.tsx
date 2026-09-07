'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Compass, ArrowRight, Sparkles, CheckCircle2, UserPlus, LogIn } from 'lucide-react';
import { ScrollAnimation } from './ScrollAnimation';

export function HomeCtaBanner() {
  return (
    <section className="w-full mb-12 sm:mb-16" id="home-final-cta-section">
      <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-indigo-700/40 bg-slate-950">
        {/* Background Image with Dark Gradient Mesh */}
        <div className="absolute inset-0 z-0">
          <Image
            src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1600&auto=format&fit=crop"
            alt="Digital Learning and Cyber Skills Exploration"
            fill
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="object-cover opacity-25"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-950/95 via-indigo-900/90 to-slate-950/95" />
          <div className="absolute -top-20 -left-20 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-4xl mx-auto px-6 py-14 sm:py-20 text-center flex flex-col items-center">
          <ScrollAnimation animation="fade-down">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-amber-300 text-xs font-bold uppercase tracking-wider mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              Ready to Test Your Digital IQ?
            </div>
          </ScrollAnimation>

          <ScrollAnimation animation="fade-up" delay={0.1}>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight mb-5">
              Embark on Your Next Knowledge Quest Today
            </h2>
          </ScrollAnimation>

          <ScrollAnimation animation="fade-up" delay={0.2}>
            <p className="text-indigo-200 text-sm sm:text-base lg:text-lg max-w-xl mx-auto mb-8 leading-relaxed">
              Explore hands-on challenges across cyber safety, technology foundations, content creation, and problem solving with instant feedback.
            </p>
          </ScrollAnimation>

          <ScrollAnimation animation="zoom-in" delay={0.3}>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto mb-8">
              <Link
                href="/quests"
                id="cta-start-quests-btn"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-base rounded-2xl shadow-lg shadow-amber-500/20 transition-all hover:-translate-y-0.5"
              >
                <Compass className="w-5 h-5" />
                <span>Browse All Quests</span>
                <ArrowRight className="w-5 h-5 ml-0.5" />
              </Link>

              <Link
                href="/signup?callbackUrl=/quests"
                id="cta-signup-btn"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-4 bg-white/10 hover:bg-white/15 text-white font-bold text-base rounded-2xl border border-white/20 transition-all hover:-translate-y-0.5"
              >
                <UserPlus className="w-4 h-4" />
                <span>Create Free Student Account</span>
              </Link>
            </div>
          </ScrollAnimation>

          {/* Quick Value Points */}
          <ScrollAnimation animation="fade-up" delay={0.4}>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm text-indigo-200/90 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Zero setup required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Unlimited practice mode
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Detailed performance analytics
              </span>
            </div>
          </ScrollAnimation>
        </div>
      </div>
    </section>
  );
}
