'use client';

import type { AdminResultsStats } from '@/lib/repository';
import { CheckCircle2, TrendingUp, Clock, Compass, BarChart3 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { PassRateTrendChart } from './PassRateTrendChart';

interface AdminResultsMetricsProps {
  stats: AdminResultsStats;
  selectedStatus: string;
  onStatusSelect: (status: string) => void;
  selectedMode: string;
  onModeSelect: (mode: string) => void;
}

export function AdminResultsMetrics({
  stats,
  selectedStatus,
  onStatusSelect,
  selectedMode,
  onModeSelect
}: AdminResultsMetricsProps) {
  const { t } = useLanguage();

  return (
    <div className="space-y-4">
      {/* 1. Quick KPI Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Total Submissions */}
        <button
          type="button"
          onClick={() => {
            onStatusSelect('all');
            onModeSelect('all');
          }}
          className={`p-4 rounded-2xl border text-left transition-all duration-150 cursor-pointer ${
            selectedStatus === 'all' && selectedMode === 'all'
              ? 'bg-indigo-50/70 border-[#4F46E5] ring-2 ring-[#4F46E5]/20 shadow-xs'
              : 'bg-white border-gray-200 hover:border-gray-300 shadow-2xs hover:bg-gray-50/50'
          }`}
        >
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">{t('admin.allSubmissions')}</span>
            <div className="w-7 h-7 rounded-lg bg-indigo-100/70 text-[#4F46E5] flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#1E1B4B] tracking-tight">{stats.totalCount}</div>
          <p className="text-[11px] font-semibold text-gray-400 mt-1">{t('admin.totalRecordedAttempts')}</p>
        </button>

        {/* Pass Rate */}
        <button
          type="button"
          onClick={() => onStatusSelect(selectedStatus === 'passed' ? 'all' : 'passed')}
          className={`p-4 rounded-2xl border text-left transition-all duration-150 cursor-pointer ${
            selectedStatus === 'passed'
              ? 'bg-emerald-50/70 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
              : 'bg-white border-gray-200 hover:border-gray-300 shadow-2xs hover:bg-gray-50/50'
          }`}
        >
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">{t('admin.passRateMetric')}</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-100/80 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <div className="text-2xl font-black text-emerald-700 tracking-tight">{stats.passRate}%</div>
            <span className="text-xs font-bold text-gray-400">({t('admin.passedCountLabel', { count: stats.passedCount })})</span>
          </div>
          <div className="w-full bg-gray-100 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, stats.passRate))}%` }}
            />
          </div>
        </button>

        {/* Average Score */}
        <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-2xs text-left">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">{t('admin.avgScoreMetric')}</span>
            <div className="w-7 h-7 rounded-lg bg-amber-100/80 text-amber-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#1E1B4B] tracking-tight">{stats.avgScore}%</div>
          <p className="text-[11px] font-semibold text-gray-400 mt-1">{t('admin.acrossAllAssessments')}</p>
        </div>

        {/* Timed Exams */}
        <button
          type="button"
          onClick={() => onModeSelect(selectedMode === 'test' ? 'all' : 'test')}
          className={`p-4 rounded-2xl border text-left transition-all duration-150 cursor-pointer ${
            selectedMode === 'test'
              ? 'bg-blue-50/70 border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
              : 'bg-white border-gray-200 hover:border-gray-300 shadow-2xs hover:bg-gray-50/50'
          }`}
        >
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">{t('admin.timedExams')}</span>
            <div className="w-7 h-7 rounded-lg bg-blue-100/80 text-blue-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#1E1B4B] tracking-tight">{stats.testModeCount}</div>
          <p className="text-[11px] font-semibold text-gray-400 mt-1">{t('admin.officialEvaluations')}</p>
        </button>

        {/* Practice Runs */}
        <button
          type="button"
          onClick={() => onModeSelect(selectedMode === 'train' ? 'all' : 'train')}
          className={`p-4 rounded-2xl border text-left transition-all duration-150 col-span-2 sm:col-span-1 cursor-pointer ${
            selectedMode === 'train'
              ? 'bg-purple-50/70 border-purple-500 ring-2 ring-purple-500/20 shadow-xs'
              : 'bg-white border-gray-200 hover:border-gray-300 shadow-2xs hover:bg-gray-50/50'
          }`}
        >
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">{t('admin.practiceRuns')}</span>
            <div className="w-7 h-7 rounded-lg bg-purple-100/80 text-purple-700 flex items-center justify-center">
              <Compass className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#1E1B4B] tracking-tight">{stats.trainModeCount}</div>
          <p className="text-[11px] font-semibold text-gray-400 mt-1">{t('admin.instantFeedbackSessions')}</p>
        </button>
      </div>

      {/* 2. 30-Day Pass Rate Trend Chart */}
      <PassRateTrendChart trendData={stats.trendData} />
    </div>
  );
}

