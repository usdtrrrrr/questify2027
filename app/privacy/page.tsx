// app/privacy/page.tsx — Privacy Policy
import React from 'react';
import type { Metadata } from 'next';
import { Shield, Cookie, Eye, Lock, Server, FileText } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy — Questify',
  description: 'Questify Privacy Policy outlining our data practices, cookie usage, third-party advertising disclosures, and commitment to user privacy.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="w-full max-w-4xl mx-auto py-8 sm:py-12 space-y-10">
      {/* Header */}
      <div className="border-b border-slate-200 pb-8 space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wider">
          <Shield className="w-3.5 h-3.5 text-primary" /> Legal & Compliance
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-sm text-slate-500">
          Last updated: September 30, 2026 · Effective immediately
        </p>
      </div>

      {/* Main Content Articles */}
      <div className="space-y-8 text-slate-700 text-sm sm:text-base leading-relaxed">
        {/* Section 1: Overview */}
        <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-3 text-slate-900 font-bold text-lg">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Eye className="w-5 h-5" />
            </div>
            <h2>1. Introduction & Overview</h2>
          </div>
          <p>
            At Questify, we take your privacy seriously. This Privacy Policy explains how our platform collects, uses, and protects information when you access our website, quizzes, tests, and educator dashboards.
          </p>
          <p>
            By using Questify, you agree to the collection and use of information in accordance with this policy.
          </p>
        </section>

        {/* Section 2: Non-Sensitive Information & Data We Collect */}
        <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-3 text-slate-900 font-bold text-lg">
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <Lock className="w-5 h-5" />
            </div>
            <h2>2. Information Collection & Zero Sensitive Data Policy</h2>
          </div>
          <p>
            We strictly minimize the data we collect. <strong>Questify does not collect or process sensitive personal data</strong> such as national identification numbers, financial account credentials, payment card numbers, biometric records, or precise geolocation coordinates.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-slate-600 text-sm">
            <li><strong>Account Credentials:</strong> Basic email address and display name provided during registration for authentication and score tracking.</li>
            <li><strong>Assessment Records:</strong> Quiz answers, attempt durations, scores, and completion statuses to compute learning statistics.</li>
            <li><strong>Technical Telemetry:</strong> Standard browser type, device category, and request timestamps for platform stability and maintenance.</li>
          </ul>
        </section>

        {/* Section 3: Cookies & Local Storage */}
        <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-3 text-slate-900 font-bold text-lg">
            <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
              <Cookie className="w-5 h-5" />
            </div>
            <h2>3. Use of Cookies & Local Storage</h2>
          </div>
          <p>
            Questify utilizes standard browser cookies and local storage mechanisms to provide essential website functionality:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
              <h4 className="font-bold text-slate-900 text-sm">Session & Security Cookies</h4>
              <p className="text-xs text-slate-500">
                Keep you logged in securely and maintain your active quiz session state across page reloads.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
              <h4 className="font-bold text-slate-900 text-sm">Preference Storage</h4>
              <p className="text-xs text-slate-500">
                Save your chosen language (Vietnamese/English) and interface display options.
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-500">
            You can configure your browser to reject cookies, though certain interactive features (such as maintaining test progress) may be degraded.
          </p>
        </section>

        {/* Section 4: Third-Party Advertising & Analytics */}
        <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-3 text-slate-900 font-bold text-lg">
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <Server className="w-5 h-5" />
            </div>
            <h2>4. Third-Party Services & Advertising Disclosures</h2>
          </div>
          <p>
            To keep educational resources accessible, Questify may partner with third-party advertising networks, analytics partners, and infrastructure providers.
          </p>
          <p>
            These third parties may use cookies, web beacons, and similar technologies to measure service performance or deliver relevant advertisements. Third-party advertisers do not receive direct access to your personal test answers or educational records.
          </p>
        </section>

        {/* Section 5: Data Security & Retention */}
        <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-3 text-slate-900 font-bold text-lg">
            <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
              <FileText className="w-5 h-5" />
            </div>
            <h2>5. Data Security & Your Rights</h2>
          </div>
          <p>
            We implement industry-standard cryptographic practices (such as salted hashing for test validations and TLS encrypted connections) to protect your account and submissions.
          </p>
          <p>
            You have the right to request access to your test history, update your profile display name, or request deletion of your account at any time by reaching out through our <a href="/contact" className="text-primary font-bold hover:underline">Contact Page</a>.
          </p>
        </section>
      </div>
    </div>
  );
}
