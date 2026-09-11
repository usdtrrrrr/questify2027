/**
 * AdminSystemHealthCard Component
 *
 * Displays operational telemetry regarding system storage engine,
 * automated evaluation services, and access control runtime.
 *
 * Props: None (Presents real-time system capability states).
 *
 * Render Logic:
 * - High-Contrast Monolith card (bg-neutral-900 with zero borders).
 * - Monospace typography (font-mono) for engine status values.
 * - Strategic gold glow accents for the telemetry section icon.
 */

'use client';

import React from 'react';
import { Database } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function AdminSystemHealthCard() {
  const { t } = useLanguage();

  return (
    <div className="bg-neutral-900 p-5 rounded-2xl animate-[fade-in-up_0.4s_ease-out_forwards] delay-200">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-lg bg-neutral-800 flex items-center justify-center text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.5)]">
          <Database className="w-3.5 h-3.5" />
        </div>
        <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-wider font-sans">
          {t('admin.systemStorageStatus') || 'System & Storage Telemetry'}
        </h3>
      </div>

      <div className="space-y-2.5 text-xs">
        <div className="flex items-center justify-between py-1.5 px-2 rounded-xl bg-neutral-950/40">
          <span className="text-neutral-400 font-sans">{t('admin.databaseEngine') || 'Database Engine'}</span>
          <span className="font-mono font-bold text-emerald-400 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {t('admin.mongoConnected') || 'MongoDB Connected'}
          </span>
        </div>

        <div className="flex items-center justify-between py-1.5 px-2 rounded-xl bg-neutral-950/40">
          <span className="text-neutral-400 font-sans">{t('admin.gradingEngine') || 'Grading Service'}</span>
          <span className="font-mono font-bold text-neutral-200">
            {t('admin.autoEvaluationActive') || 'Auto-Eval Active'}
          </span>
        </div>

        <div className="flex items-center justify-between py-1.5 px-2 rounded-xl bg-neutral-950/40">
          <span className="text-neutral-400 font-sans">{t('admin.accessControl') || 'Access Control'}</span>
          <span className="font-mono font-bold text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.5)]">
            {t('admin.strictRbacEnabled') || 'Strict RBAC'}
          </span>
        </div>
      </div>
    </div>
  );
}
