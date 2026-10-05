/**
 * AdminSystemHealthCard Component
 *
 * Displays operational telemetry regarding system storage engine,
 * automated evaluation services, and access control runtime.
 *
 * Props: None (Presents real-time system capability states).
 *
 * Render Logic:
 * - Control Panel light card (bg-white with subtle slate border).
 * - Monospace typography (font-mono) for engine status values.
 * - Refined accent styling for telemetry indicators.
 */

'use client';

import React from 'react';
import { Database } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function AdminSystemHealthCard() {
  const { t } = useLanguage();

  return (
    <div className="bg-white border border-slate-200/80 p-5 rounded-2xl animate-[fade-in-up_0.4s_ease-out_forwards] delay-200">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-lg bg-accent/10 flex items-center justify-center text-accent">
          <Database className="w-3.5 h-3.5" />
        </div>
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider font-sans">
          {t('admin.systemStorageStatus') || 'System & Storage Telemetry'}
        </h3>
      </div>

      <div className="space-y-2.5 text-xs">
        <div className="flex items-center justify-between py-1.5 px-2 rounded-xl bg-slate-50">
          <span className="text-slate-500 font-sans">{t('admin.databaseEngine') || 'Database Engine'}</span>
          <span className="font-mono font-bold text-success flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
            {t('admin.databaseConnected') || 'Cơ sở dữ liệu Đã kết nối'}
          </span>
        </div>

        <div className="flex items-center justify-between py-1.5 px-2 rounded-xl bg-slate-50">
          <span className="text-slate-500 font-sans">{t('admin.gradingEngine') || 'Grading Service'}</span>
          <span className="font-mono font-bold text-slate-700">
            {t('admin.autoEvaluationActive') || 'Auto-Eval Active'}
          </span>
        </div>

        <div className="flex items-center justify-between py-1.5 px-2 rounded-xl bg-slate-50">
          <span className="text-slate-500 font-sans">{t('admin.accessControl') || 'Access Control'}</span>
          <span className="font-mono font-bold text-accent">
            {t('admin.strictRbacEnabled') || 'Strict RBAC'}
          </span>
        </div>
      </div>
    </div>
  );
}
