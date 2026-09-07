'use client';

import Link from 'next/link';
import { 
  History, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  Search, 
  Calendar, 
  Trophy, 
  TrendingUp, 
  RotateCcw,
  Loader2,
  LogIn
} from 'lucide-react';
import { useSubmissionHistory } from '@/hooks/useSubmissionHistory';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function HistoryPage() {
  const { t } = useLanguage();
  const {
    authStatus,
    history,
    loading,
    error,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    filteredHistory,
    stats,
    refetch,
    formatDate
  } = useSubmissionHistory();

  if (authStatus === 'loading' || (loading && authStatus === 'authenticated')) {
    return (
      <div className="w-full max-w-5xl mx-auto py-16 flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#4F46E5] animate-spin mb-4" />
        <h2 className="text-xl font-bold text-[#1E1B4B]">{t('history.loading')}</h2>
        <p className="text-sm text-gray-500 mt-1">{t('history.retrieving')}</p>
      </div>
    );
  }

  if (authStatus === 'unauthenticated') {
    return (
      <div className="w-full max-w-2xl mx-auto my-12 p-10 bg-white rounded-3xl border-2 border-indigo-100 shadow-xl text-center">
        <div className="w-16 h-16 bg-indigo-50 text-[#4F46E5] rounded-2xl flex items-center justify-center mx-auto mb-4">
          <LogIn className="w-8 h-8" />
        </div>
        <h2 className="text-3xl font-black text-[#1E1B4B] mb-2">{t('history.signInRequired')}</h2>
        <p className="text-gray-600 mb-8 max-w-md mx-auto text-sm leading-relaxed">
          {t('history.signInRequiredDesc')}
        </p>
        <div className="flex justify-center gap-4">
          <Link
            href="/signin?callbackUrl=/results/history"
            className="px-6 py-3 bg-[#4F46E5] text-white font-bold rounded-xl hover:bg-[#4338CA] transition-colors shadow-md shadow-indigo-500/20"
          >
            {t('nav.signIn')}
          </Link>
          <Link
            href="/quests"
            className="px-6 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
          >
            {t('nav.quests')}
          </Link>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full max-w-2xl mx-auto my-12 p-8 bg-white rounded-3xl border-2 border-red-200 text-center shadow-lg">
        <div className="w-14 h-14 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
          ⚠️
        </div>
        <h2 className="text-2xl font-black text-[#1E1B4B] mb-2">{t('history.failedToLoad')}</h2>
        <p className="text-gray-600 mb-6 text-sm">{error}</p>
        <button
          onClick={refetch}
          className="px-6 py-2.5 bg-[#4F46E5] text-white font-bold rounded-xl hover:bg-[#4338CA] transition-colors inline-flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          {t('common.retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center shadow-sm">
              <History className="w-5 h-5" />
            </div>
            <h1 className="text-3xl font-black text-[#1E1B4B] tracking-tight">{t('history.title')}</h1>
          </div>
          <p className="text-sm text-gray-600 mt-1.5">
            {t('history.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/quests"
            className="px-5 py-2.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold text-sm rounded-xl transition-colors shadow-sm flex items-center gap-2"
          >
            {t('results.exploreMore')} ⚡
          </Link>
        </div>
      </div>

      {/* Summary Stats Overview */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
      )}

      {/* History List or Empty State */}
      {history.length === 0 ? (
        <div className="bg-white rounded-3xl border-2 border-gray-200 p-12 text-center max-w-xl mx-auto shadow-sm">
          <div className="w-20 h-20 bg-indigo-50 text-[#4F46E5] rounded-full flex items-center justify-center mx-auto mb-5 text-3xl">
            📜
          </div>
          <h2 className="text-2xl font-black text-[#1E1B4B] mb-2">{t('history.noAttemptsYet')}</h2>
          <p className="text-gray-600 mb-6 text-sm leading-relaxed">
            {t('history.noAttemptsDesc')}
          </p>
          <Link
            href="/quests"
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold rounded-xl transition-all shadow-md shadow-indigo-500/20"
          >
            {t('history.startFirstQuest')} ⚡
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
          {/* Controls: Search and Filter */}
          <div className="p-4 sm:p-5 border-b border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gray-50/50">
            <div className="relative w-full sm:w-72">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder={t('history.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-4 py-2 w-full text-sm bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs font-bold text-gray-500 mr-1 hidden sm:inline">{t('history.filterLabel')}:</span>
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  statusFilter === 'all'
                    ? 'bg-[#1E1B4B] text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                {t('history.allFilter')} ({history.length})
              </button>
              <button
                onClick={() => setStatusFilter('passed')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  statusFilter === 'passed'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                {t('history.passedFilter')} ({history.filter(h => h.passed).length})
              </button>
              <button
                onClick={() => setStatusFilter('failed')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  statusFilter === 'failed'
                    ? 'bg-red-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                {t('history.failedFilter')} ({history.filter(h => !h.passed).length})
              </button>
            </div>
          </div>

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
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-gray-400">
                      {t('history.noMatch')}
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((item) => (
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
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#4F46E5] bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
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
            {filteredHistory.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-sm">
                {t('history.noMatch')}
              </div>
            ) : (
              filteredHistory.map((item) => (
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
                      <span className="text-xs font-gray-500 font-medium">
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
      )}
    </div>
  );
}
