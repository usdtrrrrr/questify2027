// app/about/page.tsx — About Questify Platform
import React from 'react';
import Link from 'next/link';
import { BookOpen, Award, Target, Zap, CheckCircle2, Users, Sparkles, Shield, ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About Us — Questify',
  description: 'Learn about Questify, our mission, interactive quiz formats, and comprehensive IC3 and digital literacy assessment tools.',
};

export default function AboutPage() {
  return (
    <div className="w-full max-w-5xl mx-auto py-8 sm:py-12 space-y-16">
      {/* Hero Section */}
      <section className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" /> Empowering Digital Excellence
        </div>
        <h1 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight">
          Master Digital Skills with Confidence & Precision
        </h1>
        <p className="text-lg text-slate-600 leading-relaxed">
          Questify is a modern digital assessment and learning platform engineered to help students, educators, and professionals master essential computer science, information literacy, and certification exams.
        </p>
      </section>

      {/* Core Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">Comprehensive Curriculum</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Aligned with international digital literacy standards, including IC3 GS5/GS6, GMetrix, Technology Foundations, Safety & Security, and Digital Citizenship.
          </p>
        </div>

        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Zap className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">Triple Learning Modes</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Practice freely in <strong>Train Mode</strong> with step-by-step explanations, challenge yourself in official <strong>Test Mode</strong>, or achieve mastery in zero-mistake <strong>Perfect Mode</strong>.
          </p>
        </div>

        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">Educator & Class Analytics</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Empowering instructors with real-time class cohort management, error rate analytics, automated passcodes, and student progress tracking.
          </p>
        </div>
      </section>

      {/* Interactive Question Types */}
      <section className="bg-slate-50 border border-slate-200/90 rounded-3xl p-8 sm:p-12 space-y-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Rich Interactive Question Engines</h2>
          <p className="text-sm text-slate-600 mt-2">
            Learning goes beyond simple multiple-choice. Questify supports 6 specialized assessment interactions:
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { title: 'Single & Multiple Choice', desc: 'Standardized and multi-selection testing with randomized choices.' },
            { title: 'Multiple True / False', desc: 'Matrix evaluations testing comprehension across multiple statements.' },
            { title: 'Matching Pairs', desc: 'Interactive concept and definition pairing with instant visual feedback.' },
            { title: 'Ordering / Sequencing', desc: 'Step-by-step logical workflow arrangement.' },
            { title: 'Hotspot Canvas', desc: 'Spatial UI click-target testing on real application screenshots.' },
            { title: 'Image & SVG Coloring', desc: 'Visual component mapping and diagram segment identification.' }
          ].map((item, idx) => (
            <div key={idx} className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs space-y-1.5">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{item.title}</span>
              </div>
              <p className="text-xs text-slate-500 leading-normal pl-6">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white p-8 sm:p-12 rounded-3xl text-center space-y-6 shadow-md">
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Ready to Test Your Knowledge?</h2>
        <p className="text-slate-300 max-w-xl mx-auto text-sm sm:text-base">
          Join thousands of learners mastering digital literacy skills with instant feedback and structured certifications.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link
            href="/quests"
            className="px-6 py-3 bg-white text-slate-900 font-bold text-sm rounded-xl hover:bg-slate-100 transition-colors shadow-sm inline-flex items-center gap-2"
          >
            <span>Explore Quests</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/contact"
            className="px-6 py-3 bg-white/10 text-white hover:bg-white/20 font-bold text-sm rounded-xl transition-colors border border-white/20"
          >
            Contact Support
          </Link>
        </div>
      </section>
    </div>
  );
}
