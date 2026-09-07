'use client';

import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { useAdminResults } from '@/hooks/useAdminResults';
import { AdminResultsMetrics } from '@/components/admin/results/AdminResultsMetrics';
import { AdminResultsFilters } from '@/components/admin/results/AdminResultsFilters';
import { AdminResultsTable } from '@/components/admin/results/AdminResultsTable';
import { ViewResultModal } from '@/components/admin/results/ViewResultModal';
import { EditResultModal } from '@/components/admin/results/EditResultModal';
import { CreateResultModal } from '@/components/admin/results/CreateResultModal';
import { DeleteResultModal } from '@/components/admin/results/DeleteResultModal';

export default function AdminResultsPage() {
  const {
    results,
    total,
    totalPages,
    page,
    setPage,
    searchTerm,
    setSearchTerm,
    selectedTest,
    setSelectedTest,
    selectedMode,
    setSelectedMode,
    selectedStatus,
    setSelectedStatus,
    sortBy,
    setSortBy,
    stats,
    availableTests,
    loading,
    actionLoading,
    selectedIds,
    toggleSelectResult,
    isAllSelected,
    toggleSelectAll,
    feedback,
    setFeedback,
    refetch,
    // Create
    isCreateModalOpen,
    setIsCreateModalOpen,
    executeCreate,
    // View
    viewingResult,
    isViewModalOpen,
    isViewLoading,
    openViewResult,
    closeViewModal,
    // Edit
    editingResult,
    isEditModalOpen,
    openEditResult,
    closeEditModal,
    executeUpdate,
    // Delete
    deletingResult,
    setDeletingResult,
    executeDeleteSingle,
    isBulkDeleteModalOpen,
    setIsBulkDeleteModalOpen,
    executeDeleteBulk
  } = useAdminResults();

  return (
    <div className="space-y-6">
      {/* Metrics Banner */}
      <AdminResultsMetrics
        stats={stats}
        selectedStatus={selectedStatus}
        onStatusSelect={(status) => {
          setSelectedStatus(status);
          setPage(1);
        }}
        selectedMode={selectedMode}
        onModeSelect={(mode) => {
          setSelectedMode(mode);
          setPage(1);
        }}
      />

      {/* Status Feedback Toast */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-sm font-semibold flex items-center justify-between border shadow-2xs transition-all duration-200 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Control Filter Bar */}
      <AdminResultsFilters
        searchTerm={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setPage(1);
        }}
        selectedTest={selectedTest}
        onTestChange={(testId) => {
          setSelectedTest(testId);
          setPage(1);
        }}
        selectedMode={selectedMode}
        onModeChange={(mode) => {
          setSelectedMode(mode);
          setPage(1);
        }}
        selectedStatus={selectedStatus}
        onStatusChange={(status) => {
          setSelectedStatus(status);
          setPage(1);
        }}
        sortBy={sortBy}
        onSortChange={setSortBy}
        availableTests={availableTests}
        selectedCount={selectedIds.length}
        onOpenCreate={() => setIsCreateModalOpen(true)}
        onOpenBulkDelete={() => setIsBulkDeleteModalOpen(true)}
        onRefresh={refetch}
        loading={loading}
      />

      {/* Results Table */}
      <AdminResultsTable
        results={results}
        loading={loading}
        total={total}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        selectedIds={selectedIds}
        isAllSelected={isAllSelected}
        onToggleSelectAll={toggleSelectAll}
        onToggleSelectResult={toggleSelectResult}
        onViewResult={openViewResult}
        onEditResult={openEditResult}
        onDeleteResult={(result) => setDeletingResult(result)}
      />

      {/* View / Inspector Modal */}
      <ViewResultModal
        isOpen={isViewModalOpen}
        onClose={closeViewModal}
        result={viewingResult}
        loading={isViewLoading}
        onOpenEdit={(r) => openEditResult(r)}
      />

      {/* Edit Result Modal */}
      <EditResultModal
        key={editingResult?._id || 'none'}
        isOpen={isEditModalOpen}
        onClose={closeEditModal}
        result={editingResult}
        onSave={executeUpdate}
        loading={actionLoading}
      />

      {/* Create Result Modal */}
      <CreateResultModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        availableTests={availableTests}
        onCreate={executeCreate}
        loading={actionLoading}
      />

      {/* Single Delete Confirmation Modal */}
      <DeleteResultModal
        isOpen={Boolean(deletingResult)}
        onClose={() => setDeletingResult(null)}
        result={deletingResult}
        onConfirm={() => deletingResult ? executeDeleteSingle(deletingResult._id) : Promise.resolve(false)}
        loading={actionLoading}
      />

      {/* Bulk Delete Confirmation Modal */}
      <DeleteResultModal
        isOpen={isBulkDeleteModalOpen}
        onClose={() => setIsBulkDeleteModalOpen(false)}
        result={null}
        isBulk={true}
        bulkCount={selectedIds.length}
        onConfirm={executeDeleteBulk}
        loading={actionLoading}
      />
    </div>
  );
}
