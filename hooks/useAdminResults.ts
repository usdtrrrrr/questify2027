import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AdminResultSummary,
  AdminResultsStats,
  AdminResultsListResponse
} from '@/lib/repository';

export interface AdminResultsFeedback {
  type: 'success' | 'error';
  message: string;
}

export function useAdminResults() {
  const [results, setResults] = useState<AdminResultSummary[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [page, setPage] = useState<number>(1);
  const limit = 10;

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [selectedTest, setSelectedTest] = useState<string>('all');
  const [selectedMode, setSelectedMode] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('date-desc');

  const [stats, setStats] = useState<AdminResultsStats>({
    totalCount: 0,
    passedCount: 0,
    failedCount: 0,
    passRate: 0,
    avgScore: 0,
    testModeCount: 0,
    trainModeCount: 0
  });

  const [availableTests, setAvailableTests] = useState<{ id: string; title: string }[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // Selection for bulk delete
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [viewingResult, setViewingResult] = useState<any | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState<boolean>(false);
  const [isViewLoading, setIsViewLoading] = useState<boolean>(false);

  const [editingResult, setEditingResult] = useState<AdminResultSummary | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);

  const [deletingResult, setDeletingResult] = useState<AdminResultSummary | null>(null);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState<boolean>(false);

  // Status notification
  const [feedback, setFeedback] = useState<AdminResultsFeedback | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  const refetch = useCallback(() => {
    setRefreshTrigger(prev => prev + 1);
  }, []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch results
  useEffect(() => {
    let ignore = false;

    const params = new URLSearchParams({
      search: debouncedSearch,
      levelId: selectedTest,
      mode: selectedMode,
      status: selectedStatus,
      sort: sortBy,
      page: page.toString(),
      limit: limit.toString()
    });

    fetch(`/api/admin/results?${params.toString()}`)
      .then(async (res) => {
        const data: AdminResultsListResponse = await res.json();
        if (!res.ok) {
          throw new Error((data as any).error || 'Failed to load results');
        }
        if (!ignore) {
          setResults(data.results || []);
          setTotal(data.total || 0);
          setTotalPages(data.pages || 1);
          if (data.stats) {
            setStats(data.stats);
          }
          if (Array.isArray(data.availableTests)) {
            setAvailableTests(data.availableTests);
          }
          // Clear selections that no longer exist
          setSelectedIds(prev => prev.filter(id => (data.results || []).some(r => r._id === id)));
          setLoading(false);
        }
      })
      .catch((err: any) => {
        if (!ignore) {
          console.error('Error fetching admin results:', err);
          setFeedback({ type: 'error', message: err.message || 'Error loading results' });
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [debouncedSearch, selectedTest, selectedMode, selectedStatus, sortBy, page, refreshTrigger]);

  // Clear feedback after 5 seconds
  useEffect(() => {
    if (feedback) {
      const timer = setTimeout(() => setFeedback(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  // Selection handlers
  const toggleSelectResult = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const isAllSelected = useMemo(() => {
    if (results.length === 0) return false;
    return results.every(r => selectedIds.includes(r._id));
  }, [results, selectedIds]);

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(results.map(r => r._id));
    }
  };

  const clearSelection = () => {
    setSelectedIds([]);
  };

  // Inspect / View details handler
  const openViewResult = async (id: string) => {
    setIsViewLoading(true);
    setIsViewModalOpen(true);
    setViewingResult(null);

    try {
      const res = await fetch(`/api/admin/results/${encodeURIComponent(id)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch result details');
      }
      setViewingResult(data.result);
    } catch (err: any) {
      console.error(err);
      setFeedback({ type: 'error', message: err.message || 'Failed to load result details' });
      setIsViewModalOpen(false);
    } finally {
      setIsViewLoading(false);
    }
  };

  const closeViewModal = () => {
    setIsViewModalOpen(false);
    setViewingResult(null);
  };

  // Edit handler
  const openEditResult = (result: AdminResultSummary) => {
    setEditingResult(result);
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setEditingResult(null);
  };

  const executeUpdate = async (id: string, updateData: any): Promise<boolean> => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/results/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update result');
      }
      setFeedback({ type: 'success', message: 'Assessment result updated successfully!' });
      closeEditModal();
      refetch();
      return true;
    } catch (err: any) {
      console.error(err);
      setFeedback({ type: 'error', message: err.message || 'Failed to update result' });
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  // Create handler
  const executeCreate = async (createData: any): Promise<boolean> => {
    setActionLoading(true);
    try {
      const res = await fetch('/api/admin/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(createData)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create result');
      }
      setFeedback({ type: 'success', message: 'New test result recorded successfully!' });
      setIsCreateModalOpen(false);
      refetch();
      return true;
    } catch (err: any) {
      console.error(err);
      setFeedback({ type: 'error', message: err.message || 'Failed to record result' });
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  // Delete single handler
  const executeDeleteSingle = async (id: string): Promise<boolean> => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/results/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete result');
      }
      setFeedback({ type: 'success', message: 'Result record deleted permanently.' });
      setDeletingResult(null);
      refetch();
      return true;
    } catch (err: any) {
      console.error(err);
      setFeedback({ type: 'error', message: err.message || 'Failed to delete result' });
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  // Bulk delete handler
  const executeDeleteBulk = async (): Promise<boolean> => {
    if (selectedIds.length === 0) return false;
    setActionLoading(true);
    try {
      const res = await fetch('/api/admin/results', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete selected results');
      }
      setFeedback({
        type: 'success',
        message: `Successfully deleted ${data.deletedCount || selectedIds.length} result records.`
      });
      setIsBulkDeleteModalOpen(false);
      setSelectedIds([]);
      refetch();
      return true;
    } catch (err: any) {
      console.error(err);
      setFeedback({ type: 'error', message: err.message || 'Failed to delete results' });
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  return {
    results,
    total,
    totalPages,
    page,
    setPage,
    limit,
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
    clearSelection,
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
  };
}
