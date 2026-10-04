// components/admin/attempts/AdminAttemptsMetrics.tsx — Metric overview cards for quest attempts
'use client';

import React from 'react';
import { Clock, AlertTriangle, CheckCircle2, ShieldAlert, Layers } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface AdminAttemptsMetricsProps {
  stats: {
    inProgressCount: number;
    expiredCount: number;
    completedCount: number;
    flaggedCount: number;
    staleCount: number;
  };
  total: number;
}

export function AdminAttemptsMetrics({ stats, total }: AdminAttemptsMetricsProps) {
  const { t, locale } = useLanguage();
  const isVi = locale === 'vi';

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4 mb-6">
      {/* 1. In Progress */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-amber-200/80 dark:border-amber-500/20 shadow-2xs">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
            {isVi ? 'Đang làm dở' : 'In Progress'}
          </span>
          <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          {stats.inProgressCount}
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
          {isVi ? `${stats.staleCount} bài treo > 24h` : `${stats.staleCount} stale > 24h`}
        </div>
      </div>

      {/* 2. Expired */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-rose-200/80 dark:border-rose-500/20 shadow-2xs">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-xs font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider">
            {isVi ? 'Đã hết hạn' : 'Expired'}
          </span>
          <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          {stats.expiredCount}
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
          {isVi ? 'Tự động khóa & hết hạn' : 'Auto-locked sessions'}
        </div>
      </div>

      {/* 3. Flagged / Integrity Inspection */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-purple-200/80 dark:border-purple-500/20 shadow-2xs">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-xs font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wider">
            {isVi ? 'Cần kiểm tra (Flagged)' : 'Flagged (Audit)'}
          </span>
          <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          {stats.flaggedCount}
        </div>
        <div className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold mt-1">
          {isVi ? 'Bảo vệ, không tự xóa' : 'Protected from auto-delete'}
        </div>
      </div>

      {/* 4. Total Filtered / Active */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {isVi ? 'Tổng số bản ghi' : 'Total Filtered'}
          </span>
          <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </div>
        </div>
        <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          {total}
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
          {isVi ? 'Bao gồm đang làm & quá hạn' : 'In-progress & expired records'}
        </div>
      </div>
    </div>
  );
}
