// app/terms/page.tsx — Terms of Service
import React from 'react';
import type { Metadata } from 'next';
import { Scale, CheckCircle2, AlertOctagon, BookOpen, ShieldAlert, Award } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Service — Questify',
  description: 'Questify Terms of Service governing platform usage, test integrity, educational accounts, and intellectual property.',
};

export default function TermsOfServicePage() {
  return (
    <div className="w-full max-w-4xl mx-auto py-8 sm:py-12 space-y-10">
      {/* Header */}
      <div className="border-b border-slate-200 pb-8 space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wider">
          <Scale className="w-3.5 h-3.5 text-primary" /> User Agreement
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          Terms of Service
        </h1>
        <p className="text-sm text-slate-500">
          Last updated: September 30, 2026 · Effective immediately
        </p>
      </div>

      {/* Main Terms */}
      <div className="space-y-8 text-slate-700 text-sm sm:text-base leading-relaxed">
        {/* Term 1: Acceptance */}
        <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="text-slate-900 font-bold text-lg flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            1. Acceptance of Terms
          </h2>
          <p>
            Welcome to Questify. By accessing or using our website, educational assessments, educator tools, or student dashboards, you agree to comply with and be bound by these Terms of Service. If you do not agree to these terms, please do not use our services.
          </p>
        </section>

        {/* Term 2: Assessment Integrity */}
        <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="text-slate-900 font-bold text-lg flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" />
            2. Academic & Assessment Integrity
          </h2>
          <p>
            Questify is dedicated to honest skill mastery and certification readiness. When taking graded assessments or official tests on the platform:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-slate-600 text-sm">
            <li>You agree to submit only your own independent work during official timed tests.</li>
            <li>You agree not to bypass, reverse-engineer, or tamper with the client-side question timer, answer hashing, or grading mechanisms.</li>
            <li>Attempts with detected submission tampering or hash inconsistencies will be flagged and reviewed by administrators.</li>
          </ul>
        </section>

        {/* Term 3: Educator & Student Accounts */}
        <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="text-slate-900 font-bold text-lg flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-500" />
            3. Account Responsibilities
          </h2>
          <p>
            You are responsible for maintaining the confidentiality of your account credentials and access codes. You agree to notify Questify immediately of any unauthorized access to your account.
          </p>
          <p>
            Educators and instructors are responsible for the management of their classroom cohorts, student email enrollments, and customized test content.
          </p>
        </section>

        {/* Term 4: Intellectual Property */}
        <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="text-slate-900 font-bold text-lg flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-indigo-500" />
            4. Intellectual Property & Fair Use
          </h2>
          <p>
            All platform software, interface designs, logos, interactive renderers, and proprietary curriculum structures are owned by Questify.
          </p>
          <p>
            Educational questions and practice materials provided on the platform are intended exclusively for personal study, classroom instruction, and certification preparation.
          </p>
        </section>

        {/* Term 5: Limitation of Liability */}
        <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <h2 className="text-slate-900 font-bold text-lg flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 text-rose-500" />
            5. Disclaimer & Limitation of Liability
          </h2>
          <p>
            Questify is provided on an &quot;as is&quot; and &quot;as available&quot; basis. While we strive for maximum uptime and curriculum accuracy, we do not warrant that test services will be uninterrupted or error-free.
          </p>
          <p>
            Questions regarding these terms may be directed to our support team via our <a href="/contact" className="text-primary font-bold hover:underline">Contact Page</a>.
          </p>
        </section>
      </div>
    </div>
  );
}
