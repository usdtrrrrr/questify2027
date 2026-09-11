/**
 * RecentHistory Component
 *
 * Displays the latest assessment submissions and evaluation outcomes
 * in a high-contrast monolith data table without borders.
 *
 * Props:
 * - submissions: Array of recent submission entities containing learner, test title,
 *   score, passing flag, mode, and timestamp.
 *
 * Render Logic:
 * - Employs High-Contrast Monolith style (bg-neutral-900 with subtle row hover effects).
 * - Zero borders across the entire container and table rows.
 * - Monospace typography (font-mono) for scores, ratios, modes, and timestamps.
 * - Strategic gold glow accents for the card header icon and drilldown navigation link.
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { Activity, ArrowUpRight, CheckCircle2, XCircle } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { AdminRecentSubmission } from './types';

function formatTimeAgo(dateInput?: Date | string): string {
  if (!dateInput) return 'Recently';
  const date = new Date(dateInput);
  const now = new Date();
  const diffSecs = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSecs < 60) return 'Just now';
  const diffMins = Math.floor(diffSecs / 60);
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export interface RecentHistoryProps {
  submissions: AdminRecentSubmission[];
}

export function RecentHistory({ submissions }: RecentHistoryProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-neutral-900 rounded-2xl p-5 overflow-hidden animate-[fade-in-up_0.4s_ease-out_forwards] delay-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-neutral-800 flex items-center justify-center text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.5)]">
            <Activity className="w-3.5 h-3.5" />
          </div>
          <h2 className="text-base font-bold text-white tracking-tight">
            {t('admin.recentQuizSubmissions') || 'Recent Submissions'}
          </h2>
        </div>
        <Link
          href="/admin/results"
          className="text-xs font-bold text-yellow-500 hover:text-yellow-400 flex items-center gap-0.5 transition-colors"
        >
          {t('admin.viewAllResults') || 'View All'} <ArrowUpRight className="w-3 h-3" />
        </Link>
      </div>

      {submissions.length === 0 ? (
        <div className="py-10 text-center text-neutral-500 text-sm font-sans">
          {t('admin.noSubmissionsRecorded') || 'No recent submissions recorded.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead>
              <tr className="bg-neutral-950/60 text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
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
                  className="hover:bg-neutral-800/60 transition-colors duration-200"
                >
                  <td className="px-4 py-3 rounded-l-xl">
                    <div className="flex items-center gap-2.5">
                      <div className="w-6 h-6 rounded-lg bg-neutral-800 text-neutral-300 font-mono font-bold flex items-center justify-center text-[10px] shrink-0">
                        {sub.user.substring(0, 2).toUpperCase()}
                      </div>
                      <span className="font-bold text-neutral-200 max-w-[140px] truncate" title={sub.user}>
                        {sub.user}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-neutral-400 max-w-[180px] truncate block font-sans" title={sub.testTitle}>
                      {sub.testTitle}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-mono font-bold text-[11px] ${
                        sub.isPassed
                          ? 'bg-emerald-950/40 text-emerald-400'
                          : 'bg-rose-950/40 text-rose-400'
                      }`}
                    >
                      {sub.isPassed ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <XCircle className="w-3 h-3 text-rose-400" />
                      )}
                      {sub.totalScore}/{sub.maxPossibleScore} ({sub.scorePct}%)
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono uppercase text-[10px] px-2 py-0.5 rounded bg-neutral-800 text-neutral-400">
                      {sub.mode}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-neutral-500 font-mono text-[11px] rounded-r-xl">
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
