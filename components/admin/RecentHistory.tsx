/**
 * RecentHistory Component
 *
 * Displays the latest assessment submissions and evaluation outcomes
 * in a clean light-themed data table.
 *
 * Props:
 * - submissions: Array of recent submission entities containing learner, test title,
 *   score, passing flag, mode, and timestamp.
 *
 * Render Logic:
 * - Employs Control Panel light style (bg-white with subtle slate border and row hover effects).
 * - Monospace typography (font-mono) for scores, ratios, modes, and timestamps.
 * - Refined primary & accent styling for header icons and navigation links.
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { Activity, ArrowUpRight, CheckCircle2, XCircle } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { formatTimeAgo } from '@/lib/utils/date';
import { AdminRecentSubmission } from './types';

export interface RecentHistoryProps {
  submissions: AdminRecentSubmission[];
}

export function RecentHistory({ submissions }: RecentHistoryProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-5 overflow-hidden animate-[fade-in-up_0.4s_ease-out_forwards] delay-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-accent/10 flex items-center justify-center text-accent">
            <Activity className="w-3.5 h-3.5" />
          </div>
          <h2 className="text-base font-bold text-ink tracking-tight">
            {t('admin.recentQuizSubmissions') || 'Recent Submissions'}
          </h2>
        </div>
        <Link
          href="/admin/results"
          className="text-xs font-bold text-primary hover:text-primary/90 flex items-center gap-0.5 transition-colors"
        >
          {t('admin.viewAllResults') || 'View All'} <ArrowUpRight className="w-3 h-3" />
        </Link>
      </div>

      {submissions.length === 0 ? (
        <div className="py-10 text-center text-slate-500 text-sm font-sans">
          {t('admin.noSubmissionsRecorded') || 'No recent submissions recorded.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead>
              <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="px-4 py-3 rounded-l-xl">{t('admin.studentUser') || 'Learner'}</th>
                <th className="px-4 py-3">{t('admin.assessment') || 'Assessment'}</th>
                <th className="px-4 py-3">{t('admin.scoreAccuracy') || 'Score & Accuracy'}</th>
                <th className="px-4 py-3">{t('admin.mode') || 'Mode'}</th>
                <th className="px-4 py-3 text-right rounded-r-xl">{t('admin.time') || 'Submitted'}</th>
              </tr>
            </thead>
            <tbody className="divide-y-0">
              {submissions.map((sub) => (
                <tr
                  key={sub.id}
                  className="hover:bg-slate-50 transition-colors duration-200"
                >
                  <td className="px-4 py-3 rounded-l-xl">
                    <div className="flex items-center gap-2.5">
                      <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 font-mono font-bold flex items-center justify-center text-[10px] shrink-0">
                        {sub.user.substring(0, 2).toUpperCase()}
                      </div>
                      <span className="font-bold text-ink max-w-[140px] truncate" title={sub.user}>
                        {sub.user}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-slate-500 max-w-[180px] truncate block font-sans" title={sub.testTitle}>
                      {sub.testTitle}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-mono font-bold text-[11px] ${
                        sub.isPassed
                          ? 'bg-success/10 text-success'
                          : 'bg-danger/10 text-danger'
                      }`}
                    >
                      {sub.isPassed ? (
                        <CheckCircle2 className="w-3 h-3 text-success" />
                      ) : (
                        <XCircle className="w-3 h-3 text-danger" />
                      )}
                      {sub.totalScore}/{sub.maxPossibleScore} ({sub.scorePct}%)
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono uppercase text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-500">
                      {sub.mode}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-400 font-mono text-[11px] rounded-r-xl">
                    {formatTimeAgo(sub.submittedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
