'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  GraduationCap,
  Shield,
  Layers,
  Users,
  Settings,
  ArrowRight,
  CheckCircle2,
  Lock
} from 'lucide-react';
import { ScrollAnimation } from './ScrollAnimation';

export function EducatorShowcaseSection() {
  return (
    <section className="w-full mb-16 sm:mb-20" id="educator-showcase-section">
      <div className="relative rounded-3xl overflow-hidden border border-slate-200/90 bg-white shadow-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Content */}
          <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-between">
            <div>
              <ScrollAnimation animation="fade-right">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-50 border border-purple-200 text-purple-700 text-xs font-bold uppercase tracking-wider mb-4">
                  <GraduationCap className="w-4 h-4" />
                  Educator &amp; Administrator Portal
                </div>
              </ScrollAnimation>

              <ScrollAnimation animation="fade-up" delay={0.1}>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight mb-4">
                  Author Custom Tests with Rich Interactive Visuals
                </h2>
              </ScrollAnimation>

              <ScrollAnimation animation="fade-up" delay={0.2}>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-8">
                  Empower your classroom, cohort, or organization. Build tailored questions with our interactive canvas editors, upload custom images, define hotspot bounding boxes, and assign tests directly to specific learners.
                </p>
              </ScrollAnimation>

              <ScrollAnimation animation="fade-up" delay={0.3}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                  <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <Layers className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">Visual Canvas Editors</h4>
                      <p className="text-slate-500 text-xs mt-0.5">Define coordinates and color zones visually.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <Lock className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">Targeted Access Control</h4>
                      <p className="text-slate-500 text-xs mt-0.5">Restrict tests by @username or user email.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <Settings className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">Reusable Question Bank</h4>
                      <p className="text-slate-500 text-xs mt-0.5">Curate questions and assemble tests rapidly.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <Users className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">Gradebook &amp; Analytics</h4>
                      <p className="text-slate-500 text-xs mt-0.5">Export student scores and view radar trends.</p>
                    </div>
                  </div>
                </div>
              </ScrollAnimation>
            </div>

            <ScrollAnimation animation="fade-up" delay={0.4}>
              <div className="flex flex-col sm:flex-row items-center gap-4 pt-4 border-t border-slate-100">
                <Link
                  href="/educator"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white font-bold text-sm rounded-xl shadow-md shadow-purple-600/20 transition-all cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Launch Educator Studio</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>

                <Link
                  href="/educator/questions"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-xl transition-all cursor-pointer"
                >
                  <span>Explore Question Bank</span>
                </Link>
              </div>
            </ScrollAnimation>
          </div>

          {/* Right Column: Visual Image with Card Overlay */}
          <div className="lg:col-span-5 relative min-h-[320px] lg:min-h-full bg-slate-900 overflow-hidden">
            <Image
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1200&auto=format&fit=crop"
              alt="Educator Team Collaboration and Curriculum Testing"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover opacity-60"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

            <div className="absolute bottom-6 left-6 right-6 z-10">
              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-5 text-white">
                <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider mb-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Educator Ready
                </div>
                <p className="text-sm font-medium leading-snug text-slate-200">
                  &ldquo;Building image hotspot exams for computer hardware identification took our instructors minutes instead of days.&rdquo;
                </p>
                <p className="text-xs font-bold text-white mt-2">
                  Department of Informatics &amp; Digital Pedagogy
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
