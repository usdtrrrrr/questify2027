/**
 * AdminHeader Component
 *
 * Provides the top-level header banner for the Admin section, displaying
 * the portal identity, operational overview subtitle, and primary quick actions.
 *
 * Props: None (Self-contained administrative header with quick route navigation).
 *
 * Render Logic:
 * - Employs High-Contrast Monolith design with dark backgrounds and zero borders.
 * - Highlights the administrative shield and key actions with a gold glow accent.
 * - Staggers entry with an upward fade-in transition.
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldAlert, Users, Activity, HelpCircle, Plus } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function AdminHeader() {
  const { t } = useLanguage();

  return (
    <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 animate-[fade-in-up_0.4s_ease-out_forwards]">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-accent/10 text-accent flex items-center justify-center">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-ink tracking-tight">
            {t('admin.controlPanelTitle', undefined, 'Admin Control Panel')}
          </h1>
        </div>
        <p className="text-slate-500 mt-1.5 text-sm font-sans max-w-2xl">
          {t('admin.controlPanelSubtitle', undefined, 'Centralized dashboard for managing platform assets, assessments, test banks, and user access.')}
        </p>
      </div>

      <div className="flex items-center flex-wrap gap-2.5 shrink-0">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200/80 rounded-xl hover:bg-slate-50 hover:text-ink hover:border-slate-300 transition-colors duration-200 shadow-xs"
        >
          <Users className="w-3.5 h-3.5 text-slate-400" />
          {t('admin.users') || 'Manage Users'}
        </Link>
        <Link
          href="/admin/results"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200/80 rounded-xl hover:bg-slate-50 hover:text-ink hover:border-slate-300 transition-colors duration-200 shadow-xs"
        >
          <Activity className="w-3.5 h-3.5 text-slate-400" />
          {t('admin.results') || 'Manage Results'}
        </Link>
        <Link
          href="/admin/questions"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200/80 rounded-xl hover:bg-slate-50 hover:text-ink hover:border-slate-300 transition-colors duration-200 shadow-xs"
        >
          <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
          + {t('admin.questions') || 'Add Question'}
        </Link>
        <Link
          href="/educator/tests/new"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-primary rounded-xl hover:bg-primary/90 transition-colors duration-200 shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          + {t('admin.tests') || 'Create Test'}
        </Link>
      </div>
    </header>
  );
}
