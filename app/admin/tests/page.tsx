'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Plus,
  Layers,
  Search,
  BookOpen,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { ManageAccessModal } from '@/components/shared/ManageAccessModal';
import { AlertModal } from '@/components/shared/AlertModal';
import { useAdminTests, AdminTestItem } from '@/hooks/useAdminTests';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { AdminTestStatsBar } from '@/components/admin/tests/AdminTestStatsBar';
import {
  AdminTestFilterBar,
  ViewMode,
  StatusFilter,
  AccessFilter,
  CreatorFilter,
  DifficultyFilter,
  SortOption
} from '@/components/admin/tests/AdminTestFilterBar';
import { AdminTestCard } from '@/components/admin/tests/AdminTestCard';
import { AdminTestCompactCard } from '@/components/admin/tests/AdminTestCompactCard';
import { getTestAccessInfo } from '@/lib/utils/test-access';
import { isSystemOrAdminTest } from '@/lib/utils/test-helpers';
import { Modal } from '@/components/shared/Modal';

export default function AdminTestsPage() {
  const { t } = useLanguage();
  const {
    tests,
    loading,
    searchTerm,
    setSearchTerm,
    testToDelete,
    setTestToDelete,
    isDeleting,
    toast,
    setToast,
    accessModalTest,
    setAccessModalTest,
    handleTogglePublish,
    handleToggleMode: baseHandleToggleMode,
    handleDelete,
    openAccessModal,
    accessModalInitialTab,
    handlePasscodeUpdated,
    handleAllowedUsersUpdated,
    handleAllowedGroupsUpdated,
    alertModal,
    closeAlertModal
  } = useAdminTests();

  const [togglingModeKey, setTogglingModeKey] = useState<string | null>(null);
  const [copiedCodeKey, setCopiedCodeKey] = useState<string | null>(null);
  const [copiedIdKey, setCopiedIdKey] = useState<string | null>(null);
  const [deleteConfirmStep, setDeleteConfirmStep] = useState<1 | 2>(1);

  // View Mode & Detailed Filter States
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [accessFilter, setAccessFilter] = useState<AccessFilter>('all');
  const [creatorFilter, setCreatorFilter] = useState<CreatorFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [page, setPage] = useState<number>(1);
  const pageSize = 9;

  // Reset to page 1 whenever any filter changes
  const filterKey = `${searchTerm}|${statusFilter}|${accessFilter}|${creatorFilter}|${difficultyFilter}|${categoryFilter}|${selectedTag}|${sortBy}|${viewMode}`;
  const [prevFilterKey, setPrevFilterKey] = useState<string>(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }

  // Extract all unique categories
  const availableCategories = useMemo(() => {
    const catsSet = new Set<string>();
    tests.forEach((test) => {
      if (test.category && typeof test.category === 'string' && test.category.trim()) {
        catsSet.add(test.category.trim());
      }
    });
    return Array.from(catsSet).sort();
  }, [tests]);

  // Extract all unique tags
  const availableTags = useMemo(() => {
    const tagsSet = new Set<string>();
    tests.forEach((test) => {
      if (Array.isArray(test.tags)) {
        test.tags.forEach((tag) => {
          if (tag && typeof tag === 'string' && tag.trim()) {
            tagsSet.add(tag.trim().toUpperCase());
          }
        });
      }
    });
    return Array.from(tagsSet).sort();
  }, [tests]);

  // Computed summary counts for filter badges
  const summaryCounts = useMemo(() => {
    const total = tests.length;
    let published = 0;
    let draft = 0;
    let admin = 0;
    let protectedCount = 0;

    tests.forEach((t) => {
      if (t.is_published) published++;
      else draft++;

      if (isSystemOrAdminTest(t)) admin++;

      const accessInfo = getTestAccessInfo(t);
      if (!accessInfo.isPublic) protectedCount++;
    });

    return { total, published, draft, admin, protectedCount };
  }, [tests]);

  // Filtered and sorted tests calculation
  const displayedTests = useMemo(() => {
    const filtered = tests.filter((test) => {
      const accessInfo = getTestAccessInfo(test);
      const isAdmin = isSystemOrAdminTest(test);

      // 1. Search Query
      const query = searchTerm.toLowerCase().trim();
      if (query) {
        const matchesTitle = test.title?.toLowerCase().includes(query);
        const matchesId = test.id?.toLowerCase().includes(query);
        const matchesCategory = test.category?.toLowerCase().includes(query);
        const matchesCreator = test.creatorEmail?.toLowerCase().includes(query) || (isAdmin && 'admin'.includes(query));
        const matchesTags = Array.isArray(test.tags) && test.tags.some((t) => t.toLowerCase().includes(query));
        const matchesCode = accessInfo.hasPasscode && accessInfo.passcode.toLowerCase().includes(query);

        if (!matchesTitle && !matchesId && !matchesCategory && !matchesCreator && !matchesTags && !matchesCode) {
          return false;
        }
      }

      // 2. Status Filter
      if (statusFilter === 'published' && !test.is_published) return false;
      if (statusFilter === 'draft' && test.is_published) return false;

      // 3. Creator Filter
      if (creatorFilter === 'admin' && !isAdmin) return false;
      if (creatorFilter === 'system' && test.creatorEmail !== 'System') return false;
      if (creatorFilter === 'educator' && (isAdmin || test.creatorEmail === 'System')) return false;

      // 4. Access Filter
      if (accessFilter === 'public' && !accessInfo.isPublic) return false;
      if (accessFilter === 'protected' && accessInfo.isPublic) return false;

      // 5. Difficulty Filter
      if (difficultyFilter !== 'all') {
        const diff = (test.difficulty || 'medium').toLowerCase();
        if (diff !== difficultyFilter) return false;
      }

      // 6. Category Filter
      if (categoryFilter && test.category !== categoryFilter) {
        return false;
      }

      // 7. Tag Filter
      if (selectedTag) {
        const hasMatchingTag = Array.isArray(test.tags) && test.tags.some((t) => t.toUpperCase() === selectedTag.toUpperCase());
        if (!hasMatchingTag) return false;
      }

      return true;
    });

    // Apply Sorting
    return [...filtered].sort((a, b) => {
      if (sortBy === 'title_asc') {
        return (a.title || '').localeCompare(b.title || '');
      }
      if (sortBy === 'questions_desc') {
        return (b.questionCount || 0) - (a.questionCount || 0);
      }
      if (sortBy === 'passing_desc') {
        return (b.passing_threshold || 0) - (a.passing_threshold || 0);
      }
      // default: newest
      const aDate = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const bDate = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return bDate - aDate;
    });
  }, [
    tests,
    searchTerm,
    statusFilter,
    creatorFilter,
    accessFilter,
    difficultyFilter,
    categoryFilter,
    selectedTag,
    sortBy
  ]);

  // Total pages and paginated slice
  const totalPages = Math.max(1, Math.ceil(displayedTests.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const paginatedTests = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return displayedTests.slice(startIndex, startIndex + pageSize);
  }, [displayedTests, currentPage, pageSize]);

  const isFiltered =
    searchTerm !== '' ||
    statusFilter !== 'all' ||
    accessFilter !== 'all' ||
    creatorFilter !== 'all' ||
    difficultyFilter !== 'all' ||
    categoryFilter !== '' ||
    selectedTag !== '';

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setAccessFilter('all');
    setCreatorFilter('all');
    setDifficultyFilter('all');
    setCategoryFilter('');
    setSelectedTag('');
    setSortBy('newest');
  };

  const handleCopyCode = async (code: string, testId: string) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeKey(testId);
      setToast({ type: 'success', message: `Copied passcode: ${code}` });
      setTimeout(() => {
        setCopiedCodeKey((prev) => (prev === testId ? null : prev));
      }, 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  const handleCopyId = async (id: string) => {
    if (!id) return;
    try {
      await navigator.clipboard.writeText(id);
      setCopiedIdKey(id);
      setToast({ type: 'success', message: `Copied test ID: ${id}` });
      setTimeout(() => {
        setCopiedIdKey((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch (err) {
      console.error('Failed to copy ID:', err);
    }
  };

  const handleToggleMode = async (testId: string, mode: 'train' | 'test' | 'perfect', currentModes: string[]) => {
    setTogglingModeKey(`${testId}-${mode}`);
    try {
      await baseHandleToggleMode(testId, mode, currentModes);
    } finally {
      setTogglingModeKey(null);
    }
  };

  return (
    <div className="space-y-6 pb-12" id="admin-tests-management-view">
      {/* 1. Page Header & Key KPI Cards */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            {t('admin.testManagementTitle', undefined, 'Test Management')}
          </h1>
          <p className="text-xs font-medium text-slate-500 mt-1">
            {t('admin.testManagementSubtitle', undefined, 'Manage published status, access controls, and test configurations.')}
          </p>
        </div>

        <Link
          href="/educator/tests/new"
          className="self-start sm:self-auto flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Assessment</span>
        </Link>
      </div>

      {/* KPI Stats Overview Bar */}
      <AdminTestStatsBar tests={tests} />

      {/* 2. Interactive Search, Filter & Layout Controller Bar */}
      <AdminTestFilterBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        accessFilter={accessFilter}
        onAccessFilterChange={setAccessFilter}
        creatorFilter={creatorFilter}
        onCreatorFilterChange={setCreatorFilter}
        difficultyFilter={difficultyFilter}
        onDifficultyFilterChange={setDifficultyFilter}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        availableCategories={availableCategories}
        selectedTag={selectedTag}
        onTagChange={setSelectedTag}
        availableTags={availableTags}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onResetFilters={handleResetFilters}
        isFiltered={isFiltered}
        totalFiltered={displayedTests.length}
        totalCount={summaryCounts.total}
        publishedCount={summaryCounts.published}
        draftCount={summaryCounts.draft}
        adminCount={summaryCounts.admin}
        protectedCount={summaryCounts.protectedCount}
      />

      {/* 3. Main Content: Card Grid View (Default) or Compact Stream View */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs animate-pulse space-y-4"
            >
              <div className="flex justify-between items-center">
                <div className="h-5 w-24 bg-slate-200 rounded-md"></div>
                <div className="h-5 w-16 bg-slate-200 rounded-full"></div>
              </div>
              <div className="space-y-2">
                <div className="h-6 w-3/4 bg-slate-200 rounded-lg"></div>
                <div className="h-4 w-1/2 bg-slate-100 rounded-md"></div>
              </div>
              <div className="h-14 bg-slate-100 rounded-xl"></div>
              <div className="h-8 bg-slate-100 rounded-xl"></div>
            </div>
          ))}
        </div>
      ) : displayedTests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-xs">
          <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-indigo-100">
            <Search className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            {t('admin.noTestsMatch', undefined, 'No assessments found')}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {isFiltered
              ? 'None of the assessments match your search keyword or selected filters. Try adjusting your query or resetting all filters.'
              : 'There are currently no assessments registered in the database.'}
          </p>
          <div className="flex items-center justify-center gap-3 mt-5">
            {isFiltered && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                Clear All Filters
              </button>
            )}
            <Link
              href="/educator/tests/new"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New Test</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {viewMode === 'grid' ? (
            /* CARD GRID VIEW (Hero View requested by User) */
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5" id="admin-tests-card-grid">
              {paginatedTests.map((test) => (
                <AdminTestCard
                  key={test._id}
                  test={test}
                  onTogglePublish={handleTogglePublish}
                  onToggleMode={handleToggleMode}
                  togglingModeKey={togglingModeKey}
                  onCopyCode={handleCopyCode}
                  copiedCodeKey={copiedCodeKey}
                  onCopyId={handleCopyId}
                  copiedIdKey={copiedIdKey}
                  onOpenAccessModal={openAccessModal}
                  onRequestDelete={setTestToDelete}
                />
              ))}
            </div>
          ) : (
            /* Compact Card Stream View */
            <div className="space-y-3" id="admin-tests-stream-container">
              {paginatedTests.map((test) => (
                <AdminTestCompactCard
                  key={test._id}
                  test={test}
                  onTogglePublish={handleTogglePublish}
                  onToggleMode={handleToggleMode}
                  togglingModeKey={togglingModeKey}
                  onCopyCode={handleCopyCode}
                  copiedCodeKey={copiedCodeKey}
                  onCopyId={handleCopyId}
                  copiedIdKey={copiedIdKey}
                  onOpenAccessModal={openAccessModal}
                  onRequestDelete={setTestToDelete}
                />
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {displayedTests.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-white border border-slate-200 rounded-2xl shadow-xs" id="admin-tests-pagination">
              <div className="text-xs font-semibold text-slate-500">
                Showing{' '}
                <span className="font-bold text-slate-900">
                  {Math.min((currentPage - 1) * pageSize + 1, displayedTests.length)}
                </span>
                {' - '}
                <span className="font-bold text-slate-900">
                  {Math.min(currentPage * pageSize, displayedTests.length)}
                </span>{' '}
                of <span className="font-bold text-slate-900">{displayedTests.length}</span> assessments
                {displayedTests.length !== tests.length && (
                  <span className="text-slate-400 font-normal"> (filtered from {tests.length} total)</span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  disabled={currentPage <= 1}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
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
                            <span className="px-1 text-slate-400 text-xs">...</span>
                          )}
                          <button
                            type="button"
                            onClick={() => setPage(p)}
                            className={`min-w-[32px] h-8 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              p === currentPage
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'text-slate-600 hover:bg-slate-100'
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
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Manage Access Modal */}
      {accessModalTest && (
        <ManageAccessModal
          test={accessModalTest}
          isOpen={!!accessModalTest}
          onClose={() => setAccessModalTest(null)}
          onAllowedUsersUpdated={handleAllowedUsersUpdated}
          onAllowedGroupsUpdated={handleAllowedGroupsUpdated}
          onPasscodeUpdated={handlePasscodeUpdated}
          initialTab={accessModalInitialTab}
          apiEndpoint={`/api/admin/tests/${accessModalTest._id || accessModalTest.id}/access`}
        />
      )}

      {/* Delete Confirmation Modal with 2-Step Confirmation & Safe Question Preservation Warning */}
      {testToDelete && (
        <Modal
          isOpen={!!testToDelete}
          onClose={() => {
            setTestToDelete(null);
            setDeleteConfirmStep(1);
          }}
          title={deleteConfirmStep === 1 ? t('educator.deleteTestTitle', undefined, 'Delete Assessment?') : t('educator.deleteTestStep2Title', undefined, 'Step 2: Confirm Test Deletion')}
          maxWidth="max-w-md"
        >
          <div className="space-y-4">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 break-words flex items-center gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                Bước {deleteConfirmStep}/2
              </span>
              <span className="truncate">{testToDelete.title}</span>
            </div>

            {deleteConfirmStep === 1 ? (
              <>
                {/* Prominent safe question preservation warning */}
                <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-950 text-xs shadow-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-black text-emerald-800 text-sm">
                    <span>🛡️</span>
                    <span>{t('educator.deleteTestWarningSafe', undefined, 'Xóa test không xóa câu hỏi, câu hỏi vẫn còn trong ngân hàng')}</span>
                  </div>
                  <p className="text-emerald-700 leading-relaxed font-medium">
                    {t('educator.deleteTestStep1Notice', undefined, 'Lưu ý quan trọng: Xóa test không xóa câu hỏi, câu hỏi vẫn còn trong ngân hàng câu hỏi để bạn tái sử dụng cho các bài thi khác.')}
                  </p>
                </div>

                <p className="text-slate-600 text-xs leading-relaxed">
                  {t('educator.deleteTestDesc', undefined, 'Bạn có chắc chắn muốn xóa bài thi này? Cấu hình bài thi và kết quả làm bài của học viên sẽ bị xóa.')}
                </p>
              </>
            ) : (
              <>
                <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold rounded-2xl flex items-start gap-2.5">
                  <p className="leading-relaxed">
                    {t('educator.deleteTestStep2Desc', undefined, 'Vui lòng xác nhận lần cuối. Đề thi sẽ bị xóa nhưng toàn bộ câu hỏi liên quan vẫn được lưu trữ an toàn trong ngân hàng câu hỏi.')}
                  </p>
                </div>

                <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-xl font-medium">
                  ⚠️ Hành động này sẽ gỡ bỏ đề thi khỏi danh sách hiển thị, nhưng các câu hỏi vẫn được bảo tồn trọn vẹn trong kho câu hỏi.
                </div>
              </>
            )}
          </div>

          <div className="flex gap-2.5 justify-end mt-6 pt-4 border-t border-slate-100">
            {deleteConfirmStep === 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setTestToDelete(null);
                    setDeleteConfirmStep(1);
                  }}
                  disabled={isDeleting}
                  className="px-4 py-2 text-slate-700 font-bold hover:bg-slate-100 rounded-xl transition-colors text-xs cursor-pointer disabled:opacity-50"
                >
                  {t('common.cancel', undefined, 'Cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmStep(2)}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl transition-colors text-xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>{t('educator.proceedToStep2', undefined, 'Tiếp tục xác nhận')}</span>
                  <span>→</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmStep(1)}
                  disabled={isDeleting}
                  className="px-4 py-2 text-slate-700 font-bold hover:bg-slate-100 rounded-xl transition-colors text-xs cursor-pointer disabled:opacity-50"
                >
                  ← Quay lại
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await handleDelete();
                    setDeleteConfirmStep(1);
                  }}
                  disabled={isDeleting}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition-colors text-xs cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{t('educator.confirmFinalDelete', undefined, 'Xác nhận xóa vĩnh viễn đề thi')}</span>
                </button>
              </>
            )}
          </div>
        </Modal>
      )}

      {/* Toast Feedback Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 p-4 rounded-2xl text-xs font-bold flex items-center gap-3 border shadow-xl transition-all animate-in slide-in-from-bottom-5 duration-200 ${
            toast.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-rose-50 text-rose-900 border-rose-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-black/5 cursor-pointer ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {/* Alert / Notification Feedback Modal */}
      {alertModal && (
        <AlertModal
          isOpen={alertModal.isOpen}
          title={alertModal.title}
          message={alertModal.message}
          type={alertModal.type || 'info'}
          onClose={closeAlertModal}
        />
      )}
    </div>
  );
}
