// app/admin/attempts/page.tsx — Administrative Attempts Management & Maintenance Control Dashboard
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { AdminAttemptsMetrics } from '@/components/admin/attempts/AdminAttemptsMetrics';
import { AdminAttemptsFilters } from '@/components/admin/attempts/AdminAttemptsFilters';
import { AdminAttemptsTable, AdminAttemptItem } from '@/components/admin/attempts/AdminAttemptsTable';
import { DeleteAttemptModal } from '@/components/admin/attempts/DeleteAttemptModal';

export default function AdminAttemptsPage() {
  const { t, locale } = useLanguage();
  const isVi = locale === 'vi';

  // Filters & Pagination State
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [testId, setTestId] = useState('');
  const [mode, setMode] = useState('');
  const [staleOnly, setStaleOnly] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 25;

  // Data State
  const [attempts, setAttempts] = useState<AdminAttemptItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [availableTests, setAvailableTests] = useState<{ id: string; title: string }[]>([]);
  const [stats, setStats] = useState({
    inProgressCount: 0,
    expiredCount: 0,
    completedCount: 0,
    flaggedCount: 0,
    staleCount: 0
  });

  const [loading, setLoading] = useState(true);
  const [isCleaning, setIsCleaning] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Selection & Modal State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [targetAttemptToDelete, setTargetAttemptToDelete] = useState<AdminAttemptItem | null>(null);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [refreshKey, setRefreshKey] = useState(0);

  // Fetch attempts from server
  useEffect(() => {
    let ignore = false;

    async function loadAttempts() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set('page', String(page));
        params.set('limit', String(limit));
        if (status && status !== 'all') params.set('status', status);
        if (testId) params.set('testId', testId);
        if (mode) params.set('mode', mode);
        if (search.trim()) params.set('search', search.trim());
        if (staleOnly) params.set('staleOnly', 'true');

        const res = await fetch(`/api/admin/attempts?${params.toString()}`);
        if (!res.ok) throw new Error('Failed to fetch attempts');

        const data = await res.json();
        if (!ignore) {
          setAttempts(data.attempts || []);
          setTotal(data.total || 0);
          setTotalPages(data.pages || 1);
          if (data.availableTests) setAvailableTests(data.availableTests);
          if (data.stats) setStats(data.stats);
        }
      } catch (err: any) {
        console.error('Error fetching admin attempts:', err);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadAttempts();

    return () => {
      ignore = true;
    };
  }, [page, limit, status, testId, mode, search, staleOnly, refreshKey]);

  const refetch = useCallback(() => {
    setRefreshKey(k => k + 1);
  }, []);

  // Handle toast timeout
  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Selection Handlers
  const isAllSelected = attempts.length > 0 && selectedIds.length === attempts.length;

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(attempts.map(a => a._id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearch('');
    setStatus('all');
    setTestId('');
    setMode('');
    setStaleOnly(false);
    setPage(1);
    setSelectedIds([]);
  };

  // Export CSV Handler
  const handleExportCsv = () => {
    const listToExport = selectedIds.length > 0
      ? attempts.filter(a => selectedIds.includes(a._id))
      : attempts;

    if (listToExport.length === 0) return;

    const headers = [
      'Attempt ID',
      'User Name',
      'User Email',
      'User Role',
      'Test Title',
      'Test ID',
      'Mode',
      'Status',
      'Flagged',
      'Answered Questions',
      'Started At',
      'Last Updated',
      'Expired At'
    ];

    const csvRows = [headers.join(',')];

    listToExport.forEach(item => {
      const row = [
        `"${item._id}"`,
        `"${(item.userName || item.userId || '').replace(/"/g, '""')}"`,
        `"${(item.userEmail || '').replace(/"/g, '""')}"`,
        `"${item.userRole || (item.isGuest ? 'guest' : 'user')}"`,
        `"${(item.testTitle || item.testId || '').replace(/"/g, '""')}"`,
        `"${item.testId}"`,
        `"${item.mode}"`,
        `"${item.status}"`,
        `"${item.flagged ? 'YES' : 'NO'}"`,
        `"${item.answeredCount || 0}"`,
        `"${item.startedAt ? new Date(item.startedAt).toISOString() : ''}"`,
        `"${item.updatedAt ? new Date(item.updatedAt).toISOString() : ''}"`,
        `"${item.expiredAt ? new Date(item.expiredAt).toISOString() : ''}"`
      ];
      csvRows.push(row.join(','));
    });

    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `questify_attempts_audit_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Delete Action Handlers
  const handleConfirmSingleDelete = async () => {
    if (!targetAttemptToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/attempts`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attemptIds: [targetAttemptToDelete._id],
          preserveFlagged: false // Explicit single admin delete can delete flagged
        })
      });

      if (!res.ok) throw new Error('Failed to delete attempt');

      setTargetAttemptToDelete(null);
      setSelectedIds(prev => prev.filter(id => id !== targetAttemptToDelete._id));
      setToastMessage(isVi ? 'Đã xóa bài làm thành công.' : 'Attempt deleted successfully.');
      refetch();
    } catch (err: any) {
      console.error('Failed to delete attempt:', err);
      setToastMessage(isVi ? 'Lỗi khi xóa bài làm.' : 'Failed to delete attempt.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/attempts`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attemptIds: selectedIds,
          preserveFlagged: true
        })
      });

      if (!res.ok) throw new Error('Failed to delete selected attempts');

      const data = await res.json();
      setShowBulkDeleteModal(false);
      setSelectedIds([]);
      setToastMessage(
        isVi
          ? `Đã xóa ${data.deletedCount} bài làm (${data.preservedFlaggedCount} bài flagged được bảo vệ).`
          : `Deleted ${data.deletedCount} attempts (${data.preservedFlaggedCount} flagged attempts protected).`
      );
      refetch();
    } catch (err: any) {
      console.error('Failed to delete selected attempts:', err);
      setToastMessage(isVi ? 'Lỗi khi xóa hàng loạt.' : 'Failed to delete selected attempts.');
    } finally {
      setIsDeleting(false);
    }
  };

  // Run Cleanup Cron Action
  const handleRunCleanup = async () => {
    setIsCleaning(true);
    try {
      const res = await fetch(`/api/admin/attempts/cron`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to run cleanup cron');

      const data = await res.json();
      setToastMessage(
        isVi
          ? `Cron hoàn tất: Khóa ${data.expiredCount} bài hết hạn, xóa cứng ${data.deletedCount} bài quá hạn.`
          : `Cron completed: Expired ${data.expiredCount} overdue, purged ${data.deletedCount} stale records.`
      );
      refetch();
    } catch (err: any) {
      console.error('Error running cleanup cron:', err);
      setToastMessage(isVi ? 'Lỗi khi chạy cron dọn dẹp.' : 'Error running cleanup cron.');
    } finally {
      setIsCleaning(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 pb-12" id="admin-attempts-page">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-xl border border-slate-700 animate-in slide-in-from-bottom-4 duration-300">
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {t('admin.attemptsManagement') || (isVi ? 'Quản lý Bài Làm Dở & Quá Hạn' : 'In-Progress & Expired Attempts')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">
            {t('admin.attemptsSubtitle') ||
              (isVi
                ? 'Giám sát các phiên làm bài đang mở và quá hạn, kiểm tra bài làm bị treo, xuất file log và dọn dẹp cơ sở dữ liệu.'
                : 'Audit active and expired test sessions, inspect stale hanging attempts, export logs, and cleanup database records.')}
          </p>
        </div>
      </div>

      {/* Metrics Cards */}
      <AdminAttemptsMetrics stats={stats} total={total} />

      {/* Filters */}
      <AdminAttemptsFilters
        search={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        status={status}
        onStatusChange={(val) => { setStatus(val); setPage(1); }}
        testId={testId}
        onTestIdChange={(val) => { setTestId(val); setPage(1); }}
        mode={mode}
        onModeChange={(val) => { setMode(val); setPage(1); }}
        staleOnly={staleOnly}
        onStaleOnlyChange={(val) => { setStaleOnly(val); setPage(1); }}
        availableTests={availableTests}
        onReset={handleResetFilters}
      />

      {/* Table */}
      <AdminAttemptsTable
        attempts={attempts}
        loading={loading}
        total={total}
        page={page}
        totalPages={totalPages}
        onPageChange={(p) => setPage(p)}
        selectedIds={selectedIds}
        isAllSelected={isAllSelected}
        onToggleSelectAll={handleToggleSelectAll}
        onToggleSelect={handleToggleSelect}
        onDeleteSingle={(a) => setTargetAttemptToDelete(a)}
        onDeleteSelected={() => setShowBulkDeleteModal(true)}
        onExportCsv={handleExportCsv}
        onRunCleanupCron={handleRunCleanup}
        isCleaning={isCleaning}
      />

      {/* Single Delete Confirmation Modal */}
      <DeleteAttemptModal
        isOpen={Boolean(targetAttemptToDelete)}
        isDeleting={isDeleting}
        count={1}
        hasFlagged={Boolean(targetAttemptToDelete?.flagged)}
        onClose={() => setTargetAttemptToDelete(null)}
        onConfirm={handleConfirmSingleDelete}
      />

      {/* Bulk Delete Confirmation Modal */}
      <DeleteAttemptModal
        isOpen={showBulkDeleteModal}
        isDeleting={isDeleting}
        count={selectedIds.length}
        hasFlagged={attempts.some(a => selectedIds.includes(a._id) && a.flagged)}
        onClose={() => setShowBulkDeleteModal(false)}
        onConfirm={handleConfirmBulkDelete}
      />
    </div>
  );
}
