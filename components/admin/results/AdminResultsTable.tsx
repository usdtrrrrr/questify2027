'use client';

import { 
  AdminResultSummary 
} from '@/lib/repository';
import { UserRoleBadge } from '@/components/UserRoleBadge';
import { 
  CheckCircle2, 
  XCircle, 
  Eye, 
  Edit2, 
  Trash2, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  Compass, 
  FileQuestion
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface AdminResultsTableProps {
  results: AdminResultSummary[];
  loading: boolean;
  total: number;
  page: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
  selectedIds: string[];
  isAllSelected: boolean;
  onToggleSelectAll: () => void;
  onToggleSelectResult: (id: string) => void;
  onViewResult: (id: string) => void;
  onEditResult: (result: AdminResultSummary) => void;
  onDeleteResult: (result: AdminResultSummary) => void;
}

function formatSubmissionDate(dateInput: Date | string): { relative: string; full: string } {
  if (!dateInput) return { relative: 'Recently', full: 'Unknown date' };
  const d = new Date(dateInput);
  const full = d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const now = new Date();
  const diffSecs = Math.floor((now.getTime() - d.getTime()) / 1000);

  if (diffSecs < 60) return { relative: 'Just now', full };
  const diffMins = Math.floor(diffSecs / 60);
  if (diffMins < 60) return { relative: `${diffMins}m ago`, full };
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return { relative: `${diffHours}h ago`, full };
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return { relative: `${diffDays}d ago`, full };
  return {
    relative: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    full
  };
}

export function AdminResultsTable({
  results,
  loading,
  total,
  page,
  totalPages,
  onPageChange,
  selectedIds,
  isAllSelected,
  onToggleSelectAll,
  onToggleSelectResult,
  onViewResult,
  onEditResult,
  onDeleteResult
}: AdminResultsTableProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs whitespace-nowrap">
          <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3.5 w-10 text-center">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={onToggleSelectAll}
                  aria-label="Select all results"
                  className="rounded border-gray-300 text-[#4F46E5] focus:ring-[#4F46E5] cursor-pointer w-4 h-4"
                />
              </th>
              <th className="px-4 py-3.5">{t('admin.colStudentUser')}</th>
              <th className="px-4 py-3.5">{t('admin.colAssessment')}</th>
              <th className="px-4 py-3.5">{t('admin.colScore')}</th>
              <th className="px-4 py-3.5">{t('admin.colMode')}</th>
              <th className="px-4 py-3.5">{t('admin.colDate')}</th>
              <th className="px-4 py-3.5 text-right">{t('admin.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 font-medium">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-gray-400">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="w-6 h-6 border-2 border-[#4F46E5] border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs font-semibold text-gray-500">{t('admin.loadingResults')}</span>
                  </div>
                </td>
              </tr>
            ) : results.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-gray-400">
                  <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
                    <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center text-gray-400 mb-3">
                      <FileQuestion className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-bold text-gray-700">{t('admin.noResultsMatch')}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {t('admin.noResultsMatchDesc')}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              results.map((result) => {
                const isSelected = selectedIds.includes(result._id);
                const { relative, full } = formatSubmissionDate(result.submittedAt);
                const initials = (result.userName || result.userId || 'U')
                  .substring(0, 2)
                  .toUpperCase();

                return (
                  <tr
                    key={result._id}
                    className={`transition-colors ${
                      isSelected ? 'bg-indigo-50/40 hover:bg-indigo-50/60' : 'hover:bg-gray-50/70'
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="px-4 py-3.5 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelectResult(result._id)}
                        aria-label={`Select result ${result._id}`}
                        className="rounded border-gray-300 text-[#4F46E5] focus:ring-[#4F46E5] cursor-pointer w-4 h-4"
                      />
                    </td>

                    {/* Student Info */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-slate-100 to-slate-200 text-slate-700 font-black flex items-center justify-center text-[11px] border border-slate-200/80 shrink-0 shadow-2xs">
                          {initials}
                        </div>
                        <div className="flex flex-col min-w-0 max-w-[170px]">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-[#1E1B4B] truncate" title={result.userName || result.userId}>
                              {result.userName || result.userId}
                            </span>
                            {result.userRole && (
                              <UserRoleBadge role={result.userRole} />
                            )}
                          </div>
                          <span className="text-[11px] text-gray-400 truncate" title={result.userEmail || result.userId}>
                            {result.userEmail || result.userId}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Assessment Info */}
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col max-w-[190px]">
                        <span className="font-bold text-gray-800 truncate" title={result.testTitle || result.levelId}>
                          {result.testTitle || result.levelId}
                        </span>
                        <div className="flex items-center gap-1 text-[10px] text-gray-400 mt-0.5">
                          <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded text-gray-600 truncate max-w-[120px]">
                            {result.levelId}
                          </span>
                          <span>• Pass ≥{result.passingThreshold}%</span>
                        </div>
                      </div>
                    </td>

                    {/* Score & Status */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-xs ${
                            result.isPassed
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {result.isPassed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          )}
                          <span>
                            {result.totalScore}/{result.maxPossibleScore} ({result.percentage}%)
                          </span>
                        </span>
                        {result.notes && (
                          <span
                            title={`Admin Note: ${result.notes}`}
                            className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                          />
                        )}
                      </div>
                    </td>

                    {/* Mode */}
                    <td className="px-4 py-3.5">
                      {result.mode === 'train' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md font-bold text-[11px] bg-purple-50 text-purple-700 border border-purple-200">
                          <Compass className="w-3 h-3 text-purple-500" />
                          {t('admin.practiceRuns')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md font-bold text-[11px] bg-blue-50 text-blue-700 border border-blue-200">
                          <Clock className="w-3 h-3 text-blue-500" />
                          {t('admin.timedExams')}
                        </span>
                      )}
                    </td>

                    {/* Submitted Date */}
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col" title={full}>
                        <span className="font-semibold text-gray-700">{relative}</span>
                        <span className="text-[10px] text-gray-400 font-mono">{full.split(',')[0]}</span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onViewResult(result._id)}
                          title="View complete result details"
                          className="p-1.5 text-gray-500 hover:text-[#4F46E5] hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditResult(result)}
                          title="Edit score or override status"
                          className="p-1.5 text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteResult(result)}
                          title="Delete result"
                          className="p-1.5 text-gray-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {!loading && total > 0 && (
        <div className="p-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-500 font-medium">
          <div>
            {t('common.showing')} <span className="font-bold text-gray-800">{Math.min(total, (page - 1) * 10 + 1)}</span> {t('common.to')}{' '}
            <span className="font-bold text-gray-800">{Math.min(total, page * 10)}</span> {t('common.of')}{' '}
            <span className="font-bold text-gray-800">{total}</span>
          </div>

          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              {t('common.previous')}
            </button>

            <span className="px-3 py-1.5 bg-gray-50 rounded-lg font-bold text-[#1E1B4B]">
              {page} / {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {t('common.next')}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

