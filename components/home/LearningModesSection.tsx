'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Compass,
  Timer,
  BookOpen,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Flame,
  Award,
  BarChart3
} from 'lucide-react';
import { ScrollAnimation } from './ScrollAnimation';

export function LearningModesSection() {
  return (
    <section className="w-full mb-16 sm:mb-20" id="learning-modes-section">
      {/* Background container with subtle styling */}
      <div className="relative rounded-3xl bg-gradient-to-b from-ink via-primary/20 to-ink text-white p-8 sm:p-12 lg:p-16 overflow-hidden border border-primary/20 shadow-xl">
        {/* Background glow and subtle mesh */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl pointer-events-none" />

        {/* Section Header */}
        <div className="relative z-10 text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <ScrollAnimation animation="fade-down">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-accent text-xs font-bold uppercase tracking-wider mb-4 backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5" />
              Tailored Pedagogical Modes
            </div>
          </ScrollAnimation>

          <ScrollAnimation animation="fade-up" delay={0.1}>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">
              Two Distinct Ways to Learn &amp; Prove Competence
            </h2>
          </ScrollAnimation>

          <ScrollAnimation animation="fade-up" delay={0.2}>
            <p className="text-slate-300 text-sm sm:text-base mt-4 leading-relaxed">
              Whether you are discovering new digital concepts through guided self-paced exploration or testing under formal examination conditions, Questify adapts to your goals.
            </p>
          </ScrollAnimation>
        </div>

        {/* Dual Mode Cards Grid */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Card 1: Practice / Training Mode */}
          <ScrollAnimation animation="fade-right" delay={0.2}>
            <div className="h-full bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 p-6 sm:p-8 flex flex-col justify-between hover:border-success/50 transition-all group">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-success/20 border border-success/30 flex items-center justify-center text-success shadow-inner">
                    <BookOpen className="w-7 h-7" />
                  </div>
                  <span className="px-3 py-1 rounded-full bg-success/20 text-success border border-success/30 text-xs font-black uppercase tracking-wider">
                    Self-Paced Mastery
                  </span>
                </div>

                <h3 className="text-2xl font-black text-white mb-3 flex items-center gap-2">
                  Training &amp; Practice Mode
                  <Flame className="w-5 h-5 text-success" />
                </h3>

                <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-6">
                  Designed for low-stress learning. Receive instant feedback after every answer with complete conceptual explanations, hints, and unlimited retries.
                </p>

                <ul className="space-y-3 mb-8 text-sm text-slate-200">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                    <span><strong>Immediate Question Grading:</strong> Know immediately if your answer was right or wrong.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                    <span><strong>Full In-Depth Explanations:</strong> Understand the why behind every correct response.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                    <span><strong>No Timer Pressure:</strong> Explore interactive diagrams and hotspots at your own pace.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                    <span><strong>Unlimited Retries:</strong> Perfect your score and reinforce neural retention.</span>
                  </li>
                </ul>
              </div>

              <div className="pt-6 border-t border-white/10">
                <Link
                  href="/quests"
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-success hover:bg-success/90 text-white font-black text-sm rounded-xl transition-all shadow-lg hover:shadow-success/25"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Start Practice Quest</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
            </div>
          </ScrollAnimation>

          {/* Card 2: Official Timed Test Mode */}
          <ScrollAnimation animation="fade-left" delay={0.3}>
            <div className="h-full bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 p-6 sm:p-8 flex flex-col justify-between hover:border-accent/50 transition-all group">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-accent/20 border border-accent/30 flex items-center justify-center text-accent shadow-inner">
                    <Timer className="w-7 h-7" />
                  </div>
                  <span className="px-3 py-1 rounded-full bg-accent/20 text-accent border border-accent/30 text-xs font-black uppercase tracking-wider">
                    Formal Certification
                  </span>
                </div>

                <h3 className="text-2xl font-black text-white mb-3 flex items-center gap-2">
                  Official Timed Assessment
                  <Award className="w-5 h-5 text-accent" />
                </h3>

                <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-6">
                  Simulate real-world examination standards. Strict countdown timers, locked answers until final submission, and official scoring analytics for institution records.
                </p>

                <ul className="space-y-3 mb-8 text-sm text-slate-200">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                    <span><strong>Live Countdown Timer:</strong> Real-time clock with automatic submission at expiry.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                    <span><strong>Single Comprehensive Evaluation:</strong> Final score, breakdown, and pass/fail verdict.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                    <span><strong>Verified Educator Results:</strong> Recorded directly to your user account and educator gradebook.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                    <span><strong>Competency Radar Analytics:</strong> Detailed diagnosis across all tested skill domains.</span>
                  </li>
                </ul>
              </div>

              <div className="pt-6 border-t border-white/10">
                <Link
                  href="/quests"
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-accent hover:bg-accent/90 text-ink font-black text-sm rounded-xl transition-all shadow-lg hover:shadow-accent/25"
                >
                  <Timer className="w-4 h-4" />
                  <span>Browse Timed Tests</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
            </div>
          </ScrollAnimation>
        </div>
      </div>
    </section>
  );
}
