'use client';

import Link from 'next/link';
import { Calendar, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { HistoryItem } from '@/hooks/useSubmissionHistory';

interface HistoryListProps {
  items: HistoryItem[];
  formatDate: (date: string | Date | null) => string;
}

export function HistoryList({ items, formatDate }: HistoryListProps) {
  const { t } = useLanguage();

  return (
    <div id="history-list-container">
      {/* Attempts Table (Desktop) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-500">
            <tr>
              <th className="px-6 py-4 font-bold">{t('history.tableQuest')}</th>
              <th className="px-6 py-4 font-bold">{t('history.tableDate')}</th>
              <th className="px-6 py-4 font-bold">{t('history.tableScore')}</th>
              <th className="px-6 py-4 font-bold">{t('history.tableThreshold')}</th>
              <th className="px-6 py-4 font-bold">{t('history.tableStatus')}</th>
              <th className="px-6 py-4 font-bold text-right">{t('history.tableReview')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-gray-400">
                  {t('history.noMatch')}
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="font-bold text-[#1E1B4B]">{item.testTitle}</p>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">{item.levelId}</p>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    <div className="flex items-center gap-1.5 text-xs">
                      <Calendar className="w-3.5 h-3.5 text-gray-400" />
                      <span>{formatDate(item.submittedAt)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-baseline gap-2">
                      <span className="font-black text-lg text-[#1E1B4B]">
                        {item.percentage}%
                      </span>
                      <span className="text-xs font-semibold text-gray-500">
                        ({item.totalScore}/{item.maxPossibleScore} pts)
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-xs font-semibold text-gray-500">
                    ≥ {item.passingThreshold}%
                  </td>
                  <td className="px-6 py-4">
                    {item.passed ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {t('history.passedStatus')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-red-50 text-red-700 border border-red-200">
                        <XCircle className="w-3.5 h-3.5 text-red-600" />
                        {t('history.failedStatus')}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      href={`/results?id=${item.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#4F46E5] bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <span>{t('history.viewReview')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Card List (Mobile) */}
      <div className="md:hidden divide-y divide-gray-100">
        {items.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">
            {t('history.noMatch')}
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-[#1E1B4B] text-base">{item.testTitle}</h4>
                  <p className="text-xs text-gray-400 font-mono">{item.levelId}</p>
                </div>
                {item.passed ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    {t('history.passedStatus')}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-red-50 text-red-700 border border-red-200 shrink-0">
                    <XCircle className="w-3 h-3 text-red-600" />
                    {t('history.failedStatus')}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-gray-400" />
                  {formatDate(item.submittedAt)}
                </span>
                <span className="font-semibold">
                  Req: ≥{item.passingThreshold}%
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-black text-xl text-[#1E1B4B]">
                    {item.percentage}%
                  </span>
                  <span className="text-xs text-gray-500 font-medium">
                    ({item.totalScore}/{item.maxPossibleScore} pts)
                  </span>
                </div>

                <Link
                  href={`/results?id=${item.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#4F46E5] text-white text-xs font-bold rounded-lg shadow-sm"
                >
                  {t('history.viewReview')}
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
