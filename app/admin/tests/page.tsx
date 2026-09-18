'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  Plus,
  Layers,
  Search,
  BookOpen
} from 'lucide-react';
import { ManageAccessModal } from '@/components/shared/ManageAccessModal';
import { useAdminTests, AdminTestItem } from '@/hooks/useAdminTests';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { AdminTestStatsBar } from '@/components/admin/tests/AdminTestStatsBar';
import {
  AdminTestFilterBar,
  ViewMode,
  StatusFilter,
  AccessFilter
} from '@/components/admin/tests/AdminTestFilterBar';
import { AdminTestCard } from '@/components/admin/tests/AdminTestCard';
import { AdminTestCompactCard } from '@/components/admin/tests/AdminTestCompactCard';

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
    handleAllowedUsersUpdated
  } = useAdminTests();

  const [togglingModeKey, setTogglingModeKey] = useState<string | null>(null);
  const [copiedCodeKey, setCopiedCodeKey] = useState<string | null>(null);
  const [copiedIdKey, setCopiedIdKey] = useState<string | null>(null);

  // View Mode & Filters
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [accessFilter, setAccessFilter] = useState<AccessFilter>('all');
  const [selectedTag, setSelectedTag] = useState<string>('');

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

  // Filtered tests calculation
  const displayedTests = useMemo(() => {
    return tests.filter((test) => {
      // 1. Search Query
      const query = searchTerm.toLowerCase().trim();
      if (query) {
        const matchesTitle = test.title?.toLowerCase().includes(query);
        const matchesId = test.id?.toLowerCase().includes(query);
        const matchesCreator = test.creatorEmail?.toLowerCase().includes(query);
        const matchesTags = Array.isArray(test.tags) && test.tags.some((t) => t.toLowerCase().includes(query));
        if (!matchesTitle && !matchesId && !matchesCreator && !matchesTags) {
          return false;
        }
      }

      // 2. Status Filter
      if (statusFilter === 'published' && !test.is_published) return false;
      if (statusFilter === 'draft' && test.is_published) return false;

      // 3. Access Filter
      const rawCode = test.accessCode || (Array.isArray(test.accessCodes) && test.accessCodes.length > 0 ? test.accessCodes[0]?.code : '');
      const hasCode = typeof rawCode === 'string' && rawCode.trim().length > 0;
      const userCount = Array.isArray(test.allowedUsers) ? test.allowedUsers.length : 0;
      const isExplicitPublic = test.visibility === 'public' || test.accessControl === 'public' || test.isPublic === true;
      const isPublic = isExplicitPublic || (!hasCode && userCount === 0);

      if (accessFilter === 'public' && !isPublic) return false;
      if (accessFilter === 'protected' && isPublic) return false;

      // 4. Tag Filter
      if (selectedTag) {
        const hasMatchingTag = Array.isArray(test.tags) && test.tags.some((t) => t.toUpperCase() === selectedTag.toUpperCase());
        if (!hasMatchingTag) return false;
      }

      return true;
    });
  }, [tests, searchTerm, statusFilter, accessFilter, selectedTag]);

  const isFiltered = searchTerm !== '' || statusFilter !== 'all' || accessFilter !== 'all' || selectedTag !== '';

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setAccessFilter('all');
    setSelectedTag('');
  };

  const handleCopyCode = async (code: string, testId: string) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeKey(testId);
      setToast({ type: 'success', message: `Copied access code: ${code}` });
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

  const handleToggleMode = async (testId: string, mode: 'train' | 'test', currentModes: string[]) => {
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
            {t('admin.testManagementTitle', undefined, 'Assessment Management')}
          </h1>
          <p className="text-xs font-medium text-slate-500 mt-1">
            {t('admin.testManagementSubtitle', undefined, 'Configure curriculum levels, custom assessments, security passcodes, allowed modes, and student access policies.')}
          </p>
        </div>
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
        selectedTag={selectedTag}
        onTagChange={setSelectedTag}
        availableTags={availableTags}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onResetFilters={handleResetFilters}
        isFiltered={isFiltered}
        totalFiltered={displayedTests.length}
      />

      {/* 3. Main Content: Grid Cards or Compact Stream View (NO TABLE) */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs animate-pulse space-y-4"
            >
              <div className="flex justify-between items-center">
                <div className="h-5 w-20 bg-slate-200 rounded-md"></div>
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
              ? 'None of your assessments match the active filters or search keyword. Try clearing your filters or search term.'
              : 'There are currently no assessments in your system database.'}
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
      ) : viewMode === 'grid' ? (
        /* Bento Card Grid View */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5" id="admin-tests-grid-container">
          {displayedTests.map((test) => (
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
          {displayedTests.map((test) => (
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

      {/* Manage Access Modal */}
      {accessModalTest && (
        <ManageAccessModal
          test={accessModalTest}
          isOpen={!!accessModalTest}
          onClose={() => setAccessModalTest(null)}
          onAllowedUsersUpdated={handleAllowedUsersUpdated}
          apiEndpoint={`/api/admin/tests/${accessModalTest._id}/access`}
        />
      )}

      {/* Delete Confirmation Modal */}
      {testToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200">
            <h3 className="text-lg font-black text-slate-900 mb-2">
              {t('educator.deleteTestTitle', undefined, 'Delete Assessment')}
            </h3>
            <p className="text-slate-600 mb-6 leading-relaxed text-xs">
              Are you sure you want to delete <strong className="text-slate-900">{testToDelete.title}</strong>? This will permanently delete the assessment configuration, question links, and student submission histories.
            </p>
            <div className="flex gap-2.5 justify-end">
              <button
                type="button"
                onClick={() => setTestToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 text-slate-700 font-bold hover:bg-slate-100 rounded-xl transition-colors text-xs cursor-pointer disabled:opacity-50"
              >
                {t('common.cancel', undefined, 'Cancel')}
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition-colors text-xs cursor-pointer disabled:opacity-50 flex items-center gap-2"
              >
                {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{t('educator.deleteTest', undefined, 'Delete Test')}</span>
              </button>
            </div>
          </div>
        </div>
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
    </div>
  );
}
