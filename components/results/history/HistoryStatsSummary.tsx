'use client';

import { 
  History, 
  CheckCircle2, 
  TrendingUp, 
  Trophy 
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface HistoryStatsSummaryProps {
  stats: {
    total: number;
    passedCount: number;
    passRate: number;
    avgScore: number;
    highestScore: number;
  };
}

export function HistoryStatsSummary({ stats }: HistoryStatsSummaryProps) {
  const { t } = useLanguage();

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4" id="history-stats-summary">
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-gray-500 mb-2">
          <span className="text-xs font-bold uppercase tracking-wider">{t('history.totalQuests')}</span>
          <History className="w-4 h-4 text-indigo-500" />
        </div>
        <span className="text-3xl font-black text-[#1E1B4B]">{stats.total}</span>
        <span className="text-[11px] text-gray-400 mt-1 font-medium">{t('history.attemptedByYou')}</span>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-gray-500 mb-2">
          <span className="text-xs font-bold uppercase tracking-wider">{t('history.passRate')}</span>
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-black text-emerald-600">{stats.passRate}%</span>
          <span className="text-xs font-semibold text-gray-500">({stats.passedCount}/{stats.total})</span>
        </div>
        <div className="w-full h-1.5 bg-gray-100 rounded-full mt-2 overflow-hidden">
          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${stats.passRate}%` }}></div>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-gray-500 mb-2">
          <span className="text-xs font-bold uppercase tracking-wider">{t('history.avgScore')}</span>
          <TrendingUp className="w-4 h-4 text-blue-500" />
        </div>
        <span className="text-3xl font-black text-[#1E1B4B]">{stats.avgScore}%</span>
        <span className="text-[11px] text-gray-400 mt-1 font-medium">{t('history.acrossAllAttempts')}</span>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-gray-500 mb-2">
          <span className="text-xs font-bold uppercase tracking-wider">{t('history.highestScore')}</span>
          <Trophy className="w-4 h-4 text-amber-500" />
        </div>
        <span className="text-3xl font-black text-amber-600">{stats.highestScore}%</span>
        <span className="text-[11px] text-gray-400 mt-1 font-medium">{t('history.personalBest')}</span>
      </div>
    </div>
  );
}
