import { useState, useEffect, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { adminClientCache } from '@/lib/cache/adminClientCache';

export interface TestItem {
  _id: string;
  id: string;
  title: string;
  description?: string;
  category?: string;
  difficulty?: string;
  duration?: string;
  passing_threshold?: number;
  is_published?: boolean;
  accessCode?: string;
  accessCodes?: Array<{ code: string; name: string; expiresAt?: any }>;
  accessControl?: 'public' | 'restricted' | string;
  isPublic?: boolean;
  visibility?: 'public' | 'private' | 'code';
  tags?: string[];
  allowedUsers?: string[];
  allowedModes?: string[];
  questionCount?: number;
  submissionCount?: number;
  createdBy?: string;
  creatorEmail?: string;
  createdAt?: string | Date;
}

const EDUCATOR_TESTS_CACHE_KEY = 'educator:tests';

export function useEducatorTests() {
  const { data: session, status } = useSession();
  const cachedInitial = adminClientCache.getData<TestItem[]>(EDUCATOR_TESTS_CACHE_KEY);

  const [tests, setTests] = useState<TestItem[]>(() => cachedInitial || []);
  const [loading, setLoading] = useState(!cachedInitial && !adminClientCache.has(EDUCATOR_TESTS_CACHE_KEY));
  const [isRevalidating, setIsRevalidating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'submissions' | 'questions' | 'title'>('newest');

  // Active Dropdown Menu state for Kebab Menus
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Modals state
  const [testToDelete, setTestToDelete] = useState<{ id: string; title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [accessModalTest, setAccessModalTest] = useState<{ id: string; _id: string; title: string } | null>(null);
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null);

  // Toast feedback state
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Close kebab menu on outside click or Esc
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (activeMenuId && !(e.target as HTMLElement).closest('.kebab-menu-container')) {
        setActiveMenuId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveMenuId(null);
        if (testToDelete && !isDeleting) setTestToDelete(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeMenuId, testToDelete, isDeleting]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Fetch tests
  useEffect(() => {
    if (!session?.user) return;
    let isMounted = true;

    const cached = adminClientCache.getData<TestItem[]>(EDUCATOR_TESTS_CACHE_KEY);
    Promise.resolve().then(() => {
      if (!isMounted) return;
      if (cached) {
        setTests(cached);
        setLoading(false);
        setIsRevalidating(true);
      } else {
        setLoading(true);
      }
    });

    const loadData = async () => {
      try {
        const res = await fetch('/api/educator/tests');
        const data = await res.json();
        if (!isMounted) return;
        if (res.ok && data.tests) {
          adminClientCache.set(EDUCATOR_TESTS_CACHE_KEY, data.tests);
          setTests(data.tests);
        } else {
          setToast({ type: 'error', message: data.error || 'Failed to fetch tests' });
        }
      } catch (err: any) {
        if (!isMounted) return;
        setToast({ type: 'error', message: err.message || 'Network error fetching tests' });
      } finally {
        if (isMounted) {
          setLoading(false);
          setIsRevalidating(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [session]);

  const refreshTests = async () => {
    try {
      const res = await fetch('/api/educator/tests');
      const data = await res.json();
      if (res.ok && data.tests) {
        adminClientCache.set(EDUCATOR_TESTS_CACHE_KEY, data.tests);
        setTests(data.tests);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Toggle Publish Status
  const handleTogglePublish = async (testId: string, currentStatus: boolean, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setActiveMenuId(null);
    setActionInProgressId(testId);

    const newStatus = !currentStatus;
    // Optimistic update
    setTests((prev) => {
      const updated = prev.map((t) => (t._id === testId || t.id === testId ? { ...t, is_published: newStatus } : t));
      adminClientCache.set(EDUCATOR_TESTS_CACHE_KEY, updated);
      return updated;
    });

    try {
      const res = await fetch(`/api/educator/tests/${testId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_published: newStatus })
      });
      const data = await res.json();
      if (res.ok) {
        setToast({
          type: 'success',
          message: `Test is now ${newStatus ? 'Published & Live' : 'saved as Draft'}.`
        });
      } else {
        setToast({ type: 'error', message: data.error || 'Failed to update publication status' });
        refreshTests();
      }
    } catch (err: any) {
      setToast({ type: 'error', message: err.message || 'Error updating test' });
      refreshTests();
    } finally {
      setActionInProgressId(null);
    }
  };

  // Duplicate Test
  const handleDuplicate = async (testId: string) => {
    setActiveMenuId(null);
    setActionInProgressId(testId);

    try {
      const res = await fetch(`/api/educator/tests/${testId}/duplicate`, {
        method: 'POST'
      });
      const data = await res.json();
      if (res.ok && data.test) {
        setToast({ type: 'success', message: `Test "${data.test.title}" duplicated successfully!` });
        refreshTests();
      } else {
        setToast({ type: 'error', message: data.error || 'Failed to duplicate test.' });
      }
    } catch (err: any) {
      setToast({ type: 'error', message: err.message || 'Error duplicating test' });
    } finally {
      setActionInProgressId(null);
    }
  };

  // Delete Test Execution
  const executeDeleteTest = async () => {
    if (!testToDelete) return;
    setIsDeleting(true);

    try {
      const res = await fetch(`/api/educator/tests/${testToDelete.id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok) {
        setTests((prev) => {
          const updated = prev.filter((t) => t._id !== testToDelete.id && t.id !== testToDelete.id);
          adminClientCache.set(EDUCATOR_TESTS_CACHE_KEY, updated);
          return updated;
        });
        setToast({ type: 'success', message: `Test "${testToDelete.title}" deleted successfully.` });
        setTestToDelete(null);
      } else {
        setToast({ type: 'error', message: data.error || 'Failed to delete test.' });
      }
    } catch (err: any) {
      setToast({ type: 'error', message: err.message || 'Network error deleting test.' });
    } finally {
      setIsDeleting(false);
    }
  };

  // Copy Test Link
  const handleCopyLink = (testLevelId: string, testTitle: string) => {
    setActiveMenuId(null);
    const link = `${window.location.origin}/quest/${testLevelId}`;
    navigator.clipboard.writeText(link);
    setToast({ type: 'success', message: `Share link for "${testTitle}" copied to clipboard!` });
  };

  // Filter & Sort Logic
  const filteredAndSortedTests = useMemo(() => {
    return tests
      .filter((t) => {
        // Status filter
        if (statusFilter === 'published' && !t.is_published) return false;
        if (statusFilter === 'draft' && t.is_published) return false;

        // Search filter
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        return (
          t.title?.toLowerCase().includes(q) ||
          t.category?.toLowerCase().includes(q) ||
          t.id?.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'submissions') {
          return (b.submissionCount || 0) - (a.submissionCount || 0);
        }
        if (sortBy === 'questions') {
          return (b.questionCount || 0) - (a.questionCount || 0);
        }
        if (sortBy === 'title') {
          return (a.title || '').localeCompare(b.title || '');
        }
        // default 'newest'
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });
  }, [tests, statusFilter, searchTerm, sortBy]);

  const totalCount = tests.length;
  const publishedCount = tests.filter((t) => t.is_published).length;
  const draftCount = totalCount - publishedCount;

  const summaryStats = useMemo(() => {
    const totalSubmissions = tests.reduce((sum, t) => sum + (t.submissionCount || 0), 0);
    const totalQuestions = tests.reduce((sum, t) => sum + (t.questionCount || 0), 0);
    return {
      totalSubmissions,
      totalQuestions,
      avgQuestions: tests.length > 0 ? (totalQuestions / tests.length).toFixed(1) : '0'
    };
  }, [tests]);

  return {
    status,
    tests,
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
    refreshTests,
    handleTogglePublish,
    handleDuplicate,
    executeDeleteTest,
    handleCopyLink,
    filteredAndSortedTests,
    totalCount,
    publishedCount,
    draftCount,
    summaryStats
  };
}
