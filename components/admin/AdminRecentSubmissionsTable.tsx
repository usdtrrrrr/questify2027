'use client';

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

interface AdminRecentSubmissionsTableProps {
  submissions: AdminRecentSubmission[];
}

export function AdminRecentSubmissionsTable({ submissions }: AdminRecentSubmissionsTableProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#4F46E5]" />
          <h2 className="text-base font-bold text-[#1E1B4B]">{t('admin.recentQuizSubmissions')}</h2>
        </div>
        <Link
          href="/admin/results"
          className="text-xs font-bold text-[#4F46E5] hover:underline flex items-center gap-0.5"
        >
          {t('admin.viewAllResults')} <ArrowUpRight className="w-3 h-3" />
        </Link>
      </div>

      {submissions.length === 0 ? (
        <div className="p-8 text-center text-gray-400 text-sm">
          {t('admin.noSubmissionsRecorded')}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-gray-50/80 border-b border-gray-100 text-gray-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">{t('admin.studentUser')}</th>
                <th className="px-5 py-3">{t('admin.assessment')}</th>
                <th className="px-5 py-3">{t('admin.scoreAccuracy')}</th>
                <th className="px-5 py-3">{t('admin.mode')}</th>
                <th className="px-5 py-3 text-right">{t('admin.time')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {submissions.map((sub) => (
                <tr key={sub.id} className="hover:bg-gray-50/70 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-[10px] border border-slate-200 shrink-0">
                        {sub.user.substring(0, 2).toUpperCase()}
                      </div>
                      <span className="font-bold text-[#1E1B4B] max-w-[140px] truncate" title={sub.user}>
                        {sub.user}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="font-semibold text-gray-700 max-w-[180px] truncate block" title={sub.testTitle}>
                      {sub.testTitle}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold text-[11px] ${
                          sub.isPassed
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {sub.isPassed ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <XCircle className="w-3 h-3 text-rose-600" />}
                        {sub.totalScore}/{sub.maxPossibleScore} ({sub.scorePct}%)
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="capitalize px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                      {sub.mode}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right text-gray-400 font-mono text-[11px]">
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
