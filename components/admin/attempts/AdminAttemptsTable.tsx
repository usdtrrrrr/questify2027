// components/admin/attempts/AdminAttemptsTable.tsx — Data table with batch selection, CSV export, and granular cleanup actions
'use client';

import React from 'react';
import {
  Clock,
  AlertTriangle,
  ShieldAlert,
  Trash2,
  Download,
  Play,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  BookOpen,
  Award,
  Zap,
  RefreshCw,
  FileSpreadsheet
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface AdminAttemptItem {
  _id: string;
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string | null;
  userRole?: string;
  isGuest?: boolean;
  testId: string;
  testTitle?: string;
  mode: 'train' | 'test' | 'perfect' | string;
  status: 'in_progress' | 'in-progress' | 'expired' | 'completed' | string;
  flagged?: boolean;
  flagReason?: string | null;
  flaggedAt?: string | Date | null;
  startedAt?: string | Date | null;
  updatedAt?: string | Date | null;
  expiredAt?: string | Date | null;
  answeredCount: number;
  totalQuestions: number;
  totalTimeSeconds?: number;
}

interface AdminAttemptsTableProps {
  attempts: AdminAttemptItem[];
  loading: boolean;
  total: number;
  page: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
  selectedIds: string[];
  isAllSelected: boolean;
  onToggleSelectAll: () => void;
  onToggleSelect: (id: string) => void;
  onDeleteSingle: (attempt: AdminAttemptItem) => void;
  onDeleteSelected: () => void;
  onExportCsv: () => void;
  onRunCleanupCron: () => void;
  isCleaning: boolean;
}

function formatDurationHanging(
  startedAt?: string | Date | null,
  updatedAt?: string | Date | null,
  isVi: boolean = true
): string {
  if (!startedAt) return isVi ? 'Vừa tạo' : 'Just started';
  const start = new Date(startedAt).getTime();
  const last = updatedAt ? new Date(updatedAt).getTime() : start;
  const now = Date.now();

  const diffMs = Math.max(0, now - last);
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays >= 1) {
    return isVi ? `Treo ${diffDays} ngày` : `Hanging ${diffDays}d`;
  }
  if (diffHours >= 1) {
    return isVi ? `Treo ${diffHours} giờ` : `Hanging ${diffHours}h`;
  }
  const diffMins = Math.floor(diffMs / (1000 * 60));
  return isVi ? `Treo ${diffMins} phút` : `Hanging ${diffMins}m`;
}

export function AdminAttemptsTable({
  attempts,
  loading,
  total,
  page,
  totalPages,
  onPageChange,
  selectedIds,
  isAllSelected,
  onToggleSelectAll,
  onToggleSelect,
  onDeleteSingle,
  onDeleteSelected,
  onExportCsv,
  onRunCleanupCron,
  isCleaning
}: AdminAttemptsTableProps) {
  const { t, locale } = useLanguage();
  const isVi = locale === 'vi';

  return (
    <div className="space-y-4">
      {/* Top Batch Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-bold text-slate-700 dark:text-slate-200">
            {selectedIds.length > 0 ? (
              isVi ? `Đã chọn ${selectedIds.length} / ${attempts.length} mục` : `Selected ${selectedIds.length} / ${attempts.length}`
            ) : (
              isVi ? `Hiển thị ${attempts.length} trên tổng số ${total} bản ghi` : `Showing ${attempts.length} of ${total} records`
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Export CSV Button */}
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer shadow-2xs"
            id="export-attempts-csv-btn"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('admin.exportCsv') || (isVi ? 'Xuất CSV trước khi xóa' : 'Export CSV')}</span>
          </button>

          {/* Delete Selected Button */}
          <button
            type="button"
            onClick={onDeleteSelected}
            disabled={selectedIds.length === 0}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-2xs ${
              selectedIds.length > 0
                ? 'bg-rose-600 hover:bg-rose-700 text-white cursor-pointer'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60'
            }`}
            id="bulk-delete-attempts-btn"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t('admin.deleteSelected', { count: selectedIds.length })}</span>
          </button>

          {/* Trigger Cleanup Cron Button */}
          <button
            type="button"
            onClick={onRunCleanupCron}
            disabled={isCleaning}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold transition-all cursor-pointer shadow-2xs disabled:opacity-50"
            id="run-cleanup-cron-btn"
          >
            {isCleaning ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Zap className="w-3.5 h-3.5" />
            )}
            <span>{t('admin.runCleanupNow') || (isVi ? 'Chạy Cron Dọn dẹp Ngay' : 'Run Cleanup Cron')}</span>
          </button>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={onToggleSelectAll}
                    aria-label="Select all"
                    className="rounded border-slate-300 text-primary focus:ring-primary cursor-pointer w-4 h-4"
                  />
                </th>
                <th className="px-4 py-3.5">{isVi ? 'Học viên / User' : 'Student / User'}</th>
                <th className="px-4 py-3.5">{isVi ? 'Bài thi' : 'Quest / Assessment'}</th>
                <th className="px-4 py-3.5">{isVi ? 'Chế độ' : 'Mode'}</th>
                <th className="px-4 py-3.5">{isVi ? 'Trạng thái' : 'Status'}</th>
                <th className="px-4 py-3.5">{isVi ? 'Tiến độ' : 'Progress'}</th>
                <th className="px-4 py-3.5">{isVi ? 'Thời gian treo' : 'Hanging Time'}</th>
                <th className="px-4 py-3.5">{isVi ? 'Bắt đầu' : 'Started At'}</th>
                <th className="px-4 py-3.5 text-right">{isVi ? 'Thao tác' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      <span className="text-xs font-semibold">{isVi ? 'Đang tải danh sách bài làm...' : 'Loading attempts...'}</span>
                    </div>
                  </td>
                </tr>
              ) : attempts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
                      <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center text-slate-400 mb-3">
                        <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                      </div>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        {isVi ? 'Không có bài làm dở hoặc quá hạn' : 'No in-progress or expired attempts'}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        {isVi
                          ? 'Tất cả các phiên làm bài đã hoàn thành hoặc không khớp bộ lọc.'
                          : 'All test sessions are completed or no records match your filter criteria.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                attempts.map((attempt) => {
                  const isSelected = selectedIds.includes(attempt._id);
                  const isExpired = attempt.status === 'expired';
                  const isFlagged = Boolean(attempt.flagged);
                  const answered = attempt.answeredCount || 0;
                  const totalQ = attempt.totalQuestions || 0;
                  const hangingText = formatDurationHanging(attempt.startedAt, attempt.updatedAt, isVi);

                  return (
                    <tr
                      key={attempt._id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${
                        isSelected ? 'bg-primary/5 dark:bg-primary/10' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="px-4 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => onToggleSelect(attempt._id)}
                          aria-label={`Select attempt ${attempt._id}`}
                          className="rounded border-slate-300 text-primary focus:ring-primary cursor-pointer w-4 h-4"
                        />
                      </td>

                      {/* User */}
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {attempt.userName || attempt.userId}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {attempt.userEmail || (attempt.isGuest ? (isVi ? 'Khách tự do' : 'Guest session') : attempt.userId)}
                          </span>
                        </div>
                      </td>

                      {/* Test Title */}
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col max-w-[200px] truncate">
                          <span className="font-semibold text-slate-900 dark:text-white truncate" title={attempt.testTitle}>
                            {attempt.testTitle || attempt.testId}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {attempt.testId}
                          </span>
                        </div>
                      </td>

                      {/* Mode Badge */}
                      <td className="px-4 py-3.5">
                        {attempt.mode === 'train' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 text-[10px] font-bold">
                            <BookOpen className="w-3 h-3" />
                            {isVi ? 'Luyện tập' : 'Train'}
                          </span>
                        ) : attempt.mode === 'perfect' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 text-[10px] font-bold">
                            <Sparkles className="w-3 h-3" />
                            {isVi ? 'Thử thách' : 'Perfect'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 text-[10px] font-bold">
                            <Award className="w-3 h-3" />
                            {isVi ? 'Thi thử' : 'Test'}
                          </span>
                        )}
                      </td>

                      {/* Status Badge */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {isExpired ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 text-[10px] font-bold">
                              <AlertTriangle className="w-3 h-3" />
                              {isVi ? 'Đã hết hạn' : 'Expired'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 text-[10px] font-bold">
                              <Clock className="w-3 h-3" />
                              {isVi ? 'Đang làm' : 'In Progress'}
                            </span>
                          )}

                          {isFlagged && (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 border border-purple-300 text-[10px] font-black"
                              title={attempt.flagReason || 'Flagged for integrity review'}
                            >
                              <ShieldAlert className="w-3 h-3 text-purple-600" />
                              FLAGGED
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Progress */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {answered}{totalQ > 0 ? `/${totalQ}` : ''}
                          </span>
                          {totalQ > 0 && (
                            <span className="text-[10px] text-slate-400">
                              ({Math.round((answered / totalQ) * 100)}%)
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Hanging Time */}
                      <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400 text-xs">
                        {hangingText}
                      </td>

                      {/* Started At */}
                      <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400 text-xs" suppressHydrationWarning>
                        {attempt.startedAt
                          ? new Date(attempt.startedAt).toLocaleDateString(isVi ? 'vi-VN' : 'en-US', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          : '—'}
                      </td>

                      {/* Single Action */}
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteSingle(attempt)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                          title={isVi ? 'Xóa bài làm này' : 'Delete attempt'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between p-4 border-t border-slate-100 dark:border-slate-800 text-xs">
          <span className="text-slate-500">
            {isVi ? `Trang ${page} / ${totalPages}` : `Page ${page} of ${totalPages}`}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => onPageChange(page - 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => onPageChange(page + 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
