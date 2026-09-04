import Link from 'next/link';
import { repository } from '@/lib/repository';
import { Sparkles, ArrowRight, BookOpen, GraduationCap, CheckCircle2 } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const levels = await repository.listLevels();
  const totalQuestions = levels.reduce((acc, lvl) => acc + lvl.questionCount, 0);

  return (
    <div className="w-full max-w-4xl mx-auto self-center flex flex-col gap-8 py-4 pb-16">
      {/* Clean & Simple Hero Banner */}
      <section className="bg-white rounded-3xl border-2 border-indigo-100 p-8 sm:p-12 shadow-sm flex flex-col gap-6 text-center sm:text-left">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-indigo-50 border border-indigo-200/80 rounded-full text-indigo-700 text-xs font-bold uppercase tracking-wider self-center sm:self-start">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          Digital Literacy Platform
        </div>

        <div className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
            Welcome to the Digital Skills Assessment Portal
          </h1>
          <p className="text-slate-600 text-base sm:text-lg leading-relaxed max-w-2xl">
            Test and strengthen your digital competencies across core domains through interactive exercises, question sets, and real-time feedback.
          </p>
        </div>

        {/* Primary Call to Actions */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-2">
          <Link
            href="/quests"
            className="inline-flex items-center gap-2 px-7 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm sm:text-base rounded-2xl shadow-md shadow-indigo-600/20 transition-all hover:-translate-y-0.5"
          >
            <BookOpen className="w-4 h-4" />
            Explore Quests &amp; Tests
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="/educator"
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-sm sm:text-base rounded-2xl border border-slate-200 transition-colors"
          >
            <GraduationCap className="w-4 h-4 text-indigo-600" />
            Educator Workspace
          </Link>
        </div>
      </section>

      {/* Simple Information Highlights */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-2">
          <div className="text-2xl font-black text-indigo-600">{levels.length}</div>
          <h3 className="font-bold text-slate-900 text-sm">Assessment Levels</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Multi-stage skill paths graded from beginner fundamentals to advanced applications.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-2">
          <div className="text-2xl font-black text-amber-500">{totalQuestions}+</div>
          <h3 className="font-bold text-slate-900 text-sm">Interactive Questions</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Multiple choice, ordering, matching pairs, multiple true/false, and visual hotspots.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-2">
          <div className="text-2xl font-black text-emerald-600">Instant</div>
          <h3 className="font-bold text-slate-900 text-sm">Detailed Feedback</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Immediate scoring breakdown, correct answer rationales, and category mastery analysis.
          </p>
        </div>
      </section>

      {/* Quick About / Getting Started Card */}
      <section className="bg-slate-50 border border-slate-200/80 rounded-2xl p-6 flex flex-col gap-3">
        <h2 className="text-base font-bold text-slate-900">Getting Started</h2>
        <ul className="text-xs sm:text-sm text-slate-600 space-y-2">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <span>Click <strong>Explore Quests &amp; Tests</strong> to choose an assessment and begin testing.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <span>Instructors can sign in to access the <strong>Educator Workspace</strong> to manage tests and questions.</span>
          </li>
        </ul>
      </section>
    </div>
  );
}
