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
          <div className="w-8 h-8 rounded-xl bg-neutral-900 text-yellow-500 flex items-center justify-center drop-shadow-[0_0_8px_rgba(234,179,8,0.5)]">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {t('admin.controlPanelTitle') || 'Admin Control Panel'}
          </h1>
        </div>
        <p className="text-neutral-400 mt-1.5 text-sm font-sans max-w-2xl">
          {t('admin.controlPanelSubtitle') || 'Centralized monolith dashboard for managing platform assets, assessments, test banks, and user access.'}
        </p>
      </div>

      <div className="flex items-center flex-wrap gap-2.5 shrink-0">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-neutral-300 bg-neutral-900 rounded-xl hover:bg-neutral-800 hover:text-white transition-colors duration-300"
        >
          <Users className="w-3.5 h-3.5 text-neutral-400" />
          {t('admin.users') || 'Manage Users'}
        </Link>
        <Link
          href="/admin/results"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-neutral-300 bg-neutral-900 rounded-xl hover:bg-neutral-800 hover:text-white transition-colors duration-300"
        >
          <Activity className="w-3.5 h-3.5 text-neutral-400" />
          {t('admin.results') || 'Manage Results'}
        </Link>
        <Link
          href="/admin/questions"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-neutral-300 bg-neutral-900 rounded-xl hover:bg-neutral-800 hover:text-white transition-colors duration-300"
        >
          <HelpCircle className="w-3.5 h-3.5 text-neutral-400" />
          + {t('admin.questions') || 'Add Question'}
        </Link>
        <Link
          href="/educator/tests/new"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-yellow-500 bg-neutral-900 rounded-xl hover:bg-neutral-800 transition-colors duration-300 drop-shadow-[0_0_8px_rgba(234,179,8,0.5)]"
        >
          <Plus className="w-3.5 h-3.5" />
          + {t('admin.tests') || 'Create Test'}
        </Link>
      </div>
    </header>
  );
}
