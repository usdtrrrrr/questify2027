'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Plus,
  Search,
  GraduationCap,
  Users,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  Layers,
  X,
  Loader2,
  Trash2,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ChevronDown
} from 'lucide-react';
import { ManageAccessModal } from '@/components/shared/ManageAccessModal';
import { useEducatorTests } from '@/hooks/useEducatorTests';
import { EducatorTestCard } from '@/components/educator/EducatorTestCard';
import { DeleteEducatorTestModal } from '@/components/educator/DeleteEducatorTestModal';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function EducatorDashboardPage() {
  const { t } = useLanguage();
  const {
    status,
    setTests,
    loading,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    sortBy,
    setSortBy,
    activeMenuId,
    setActiveMenuId,
    testToDelete,
    setTestToDelete,
    isDeleting,
    accessModalTest,
    setAccessModalTest,
    actionInProgressId,
    toast,
    setToast,
    handleTogglePublish,
    handleDuplicate,
    executeDeleteTest,
    handleCopyLink,
    filteredAndSortedTests,
    totalCount,
    publishedCount,
    draftCount,
    summaryStats
  } = useEducatorTests();

  const [page, setPage] = useState<number>(1);
  const pageSize = 6;

  // Reset to page 1 whenever filters or sorting change
  const filterKey = `${searchTerm}|${statusFilter}|${sortBy}`;
  const [prevFilterKey, setPrevFilterKey] = useState<string>(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedTests.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const paginatedTests = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredAndSortedTests.slice(startIndex, startIndex + pageSize);
  }, [filteredAndSortedTests, currentPage, pageSize]);

  if (status === 'loading') {
    return (
      <div className="w-full py-12 flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#4F46E5]" />
          <p className="text-sm font-bold text-gray-500">{t('educator.loadingWorkspace')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8">
      {/* Toast Feedback Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 p-4 rounded-2xl text-sm font-semibold flex items-center gap-3 border shadow-lg transition-all animate-in slide-in-from-bottom-5 duration-200 ${
            toast.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-rose-50 text-rose-900 border-rose-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="p-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
              <GraduationCap className="w-5 h-5" />
            </span>
            <span className="text-xs font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200/60">
              {t('educator.title')}
            </span>
          </div>
          <h1 className="text-3xl font-black text-[#1E1B4B] tracking-tight">{t('educator.dashboard')}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {t('educator.dashboardSubtitle')}
          </p>
        </div>

        <Link
          href="/educator/tests/new"
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#4F46E5] text-white font-extrabold rounded-2xl hover:bg-[#4338CA] active:scale-95 transition-all shadow-md hover:shadow-lg text-sm shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>{t('educator.createTestBtn')}</span>
        </Link>
      </div>

      {/* Aggregate Educator Statistics Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="educator-aggregate-stats">
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-gray-400">{t('educator.totalAssessments')}</p>
            <div className="text-2xl font-black text-[#1E1B4B] mt-1">{totalCount}</div>
            <p className="text-xs font-semibold text-gray-500 mt-1">
              <span className="text-emerald-600 font-bold">{publishedCount} {t('educator.activeBadge')}</span> • {draftCount} {t('educator.draftBadge')}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-gray-400">{t('educator.totalSubmissions')}</p>
            <div className="text-2xl font-black text-[#1E1B4B] mt-1">{summaryStats.totalSubmissions}</div>
            <p className="text-xs font-semibold text-gray-500 mt-1">{t('educator.attemptsLogged')}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-gray-400">{t('educator.questionsCount')}</p>
            <div className="text-2xl font-black text-[#1E1B4B] mt-1">{summaryStats.totalQuestions}</div>
            <p className="text-xs font-semibold text-gray-500 mt-1">{t('educator.questionStudio')}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <HelpCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-gray-400">{t('educator.avgPassRate')}</p>
            <div className="text-2xl font-black text-[#1E1B4B] mt-1">{summaryStats.avgQuestions}</div>
            <p className="text-xs font-semibold text-gray-500 mt-1">{t('educator.studentSubmissions')}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Search & Filtering Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder={t('educator.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-9 py-2.5 bg-gray-50/80 border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] focus:bg-white outline-none transition-all"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Status Filters & Sort */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center p-1 bg-gray-100/80 rounded-xl border border-gray-200 text-xs font-bold text-gray-600">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-white text-[#1E1B4B] shadow-2xs font-extrabold'
                  : 'hover:text-gray-900'
              }`}
            >
              {t('educator.allFilter')} ({totalCount})
            </button>
            <button
              onClick={() => setStatusFilter('published')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'published'
                  ? 'bg-white text-emerald-700 shadow-2xs font-extrabold'
                  : 'hover:text-emerald-700'
              }`}
            >
              {t('educator.publishedFilter')} ({publishedCount})
            </button>
            <button
              onClick={() => setStatusFilter('draft')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'draft'
                  ? 'bg-white text-amber-700 shadow-2xs font-extrabold'
                  : 'hover:text-amber-700'
              }`}
            >
              {t('educator.draftFilter')} ({draftCount})
            </button>
          </div>

          <div className="relative flex items-center gap-2 bg-gray-50 border border-gray-200 pl-3 pr-7 py-2 rounded-xl text-xs font-bold text-gray-700">
            <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="appearance-none bg-transparent outline-none cursor-pointer font-bold text-xs pr-2"
            >
              <option value="newest">{t('educator.sortByRecent')}</option>
              <option value="submissions">{t('educator.totalSubmissions')}</option>
              <option value="questions">{t('educator.sortByQuestions')}</option>
              <option value="title">{t('educator.sortByTitle')}</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 pointer-events-none absolute right-2" />
          </div>
        </div>
      </div>

      {/* Main Grid or Empty States */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs animate-pulse space-y-4">
              <div className="h-28 bg-gray-100 rounded-xl"></div>
              <div className="h-5 bg-gray-200 rounded-md w-3/4"></div>
              <div className="h-4 bg-gray-100 rounded-md w-full"></div>
              <div className="h-10 bg-gray-50 rounded-xl pt-4 border-t border-gray-100"></div>
            </div>
          ))}
        </div>
      ) : totalCount === 0 ? (
        <div className="bg-white p-12 sm:p-16 rounded-3xl border border-gray-200/80 shadow-sm text-center max-w-2xl mx-auto my-8">
          <div className="w-20 h-20 bg-indigo-50 border border-indigo-100 rounded-3xl flex items-center justify-center mx-auto mb-6 text-[#4F46E5] shadow-xs">
            <GraduationCap className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-black text-[#1E1B4B] tracking-tight mb-2">{t('educator.noTestsYet')}</h2>
          <p className="text-gray-500 font-medium text-sm leading-relaxed mb-8 max-w-md mx-auto">
            {t('educator.noTestsFoundDesc')}
          </p>
          <Link
            href="/educator/tests/new"
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#4F46E5] text-white font-extrabold rounded-2xl hover:bg-[#4338CA] transition-all shadow-md hover:shadow-lg text-sm"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{t('educator.createTestBtn')}</span>
          </Link>
        </div>
      ) : filteredAndSortedTests.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-gray-200 text-center max-w-xl mx-auto my-8 shadow-xs">
          <div className="w-14 h-14 bg-gray-50 border border-gray-200 rounded-2xl flex items-center justify-center mx-auto mb-4 text-gray-400">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-[#1E1B4B] mb-1">{t('educator.noTestsFound')}</h3>
          <p className="text-gray-500 text-xs font-medium mb-6">
            {t('educator.noTestsFoundDesc')}
          </p>
          <button
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('all');
            }}
            className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs transition-colors cursor-pointer"
          >
            {t('common.clearFilters')}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedTests.map((test) => {
              const testId = test._id || test.id;
              return (
                <EducatorTestCard
                  key={testId}
                  test={test}
                  isMenuOpen={activeMenuId === testId}
                  isBusy={actionInProgressId === testId}
                  onToggleMenu={(e) => {
                    e.stopPropagation();
                    setActiveMenuId(activeMenuId === testId ? null : testId);
                  }}
                  onCloseMenu={() => setActiveMenuId(null)}
                  onTogglePublish={(e) => handleTogglePublish(testId, !!test.is_published, e)}
                  onDuplicate={() => handleDuplicate(testId)}
                  onCopyLink={() => handleCopyLink(test.id, test.title)}
                  onOpenAccessModal={() => {
                    setActiveMenuId(null);
                    setAccessModalTest({
                      id: test.id,
                      _id: test._id,
                      title: test.title || test.id
                    });
                  }}
                  onRequestDelete={() => {
                    setActiveMenuId(null);
                    setTestToDelete({ id: testId, title: test.title || test.id });
                  }}
                />
              );
            })}
          </div>

          {/* Pagination Controls */}
          {filteredAndSortedTests.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-white border border-gray-200 rounded-2xl shadow-xs" id="educator-tests-pagination">
              <div className="text-xs font-semibold text-gray-500">
                {t('common.showing', undefined, 'Showing')}{' '}
                <span className="font-bold text-[#1E1B4B]">
                  {Math.min((currentPage - 1) * pageSize + 1, filteredAndSortedTests.length)}
                </span>
                {' - '}
                <span className="font-bold text-[#1E1B4B]">
                  {Math.min(currentPage * pageSize, filteredAndSortedTests.length)}
                </span>{' '}
                {t('common.of', undefined, 'of')}{' '}
                <span className="font-bold text-[#1E1B4B]">{filteredAndSortedTests.length}</span>{' '}
                {t('educator.totalAssessments', undefined, 'assessments')}
                {filteredAndSortedTests.length !== totalCount && (
                  <span className="text-gray-400 font-normal"> ({t('common.filteredFrom', undefined, 'filtered from')} {totalCount} {t('common.total', undefined, 'total')})</span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  disabled={currentPage <= 1}
                  className="px-3 py-1.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>{t('common.previous')}</span>
                </button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => {
                      if (totalPages <= 7) return true;
                      if (p === 1 || p === totalPages) return true;
                      return Math.abs(p - currentPage) <= 1;
                    })
                    .map((p, idx, arr) => {
                      const showEllipsisBefore = idx > 0 && p - arr[idx - 1] > 1;
                      return (
                        <React.Fragment key={p}>
                          {showEllipsisBefore && (
                            <span className="px-1 text-gray-400 text-xs">...</span>
                          )}
                          <button
                            type="button"
                            onClick={() => setPage(p)}
                            className={`min-w-[32px] h-8 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              p === currentPage
                                ? 'bg-[#4F46E5] text-white shadow-xs'
                                : 'text-gray-600 hover:bg-gray-100'
                            }`}
                          >
                            {p}
                          </button>
                        </React.Fragment>
                      );
                    })}
                </div>

                <button
                  type="button"
                  onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                  disabled={currentPage >= totalPages}
                  className="px-3 py-1.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{t('common.next')}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Delete Test Confirmation Modal */}
      <DeleteEducatorTestModal
        test={testToDelete}
        isOpen={!!testToDelete}
        isDeleting={isDeleting}
        onClose={() => setTestToDelete(null)}
        onConfirm={executeDeleteTest}
      />

      {/* Manage Access Modal */}
      {accessModalTest && (
        <ManageAccessModal
          test={accessModalTest}
          isOpen={true}
          onClose={() => setAccessModalTest(null)}
          onAllowedUsersUpdated={(newUserIds) => {
            setTests((prev) =>
              prev.map((t) => (t._id === accessModalTest._id ? { ...t, allowedUsers: newUserIds } : t))
            );
          }}
          onAllowedGroupsUpdated={(newGroupIds) => {
            setTests((prev) =>
              prev.map((t) => (t._id === accessModalTest._id ? { ...t, allowedGroupIds: newGroupIds, allowedGroups: newGroupIds } : t))
            );
          }}
          apiEndpoint={`/api/educator/tests/${accessModalTest._id || accessModalTest.id}/access`}
        />
      )}
    </div>
  );
}
