import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { HistoryItem } from '@/app/api/results/history/route';
import { adminClientCache } from '@/lib/cache/adminClientCache';

export type { HistoryItem };
export type SubmissionHistoryStatusFilter = 'all' | 'passed' | 'failed';
export type SubmissionHistorySortOption = 'date-desc' | 'date-asc' | 'score-desc' | 'score-asc';

export interface SubmissionHistoryStats {
  total: number;
  passedCount: number;
  passRate: number;
  avgScore: number;
  highestScore: number;
}

const SUBMISSION_HISTORY_CACHE_KEY = 'user:submission_history';

export function useSubmissionHistory() {
  const { status: authStatus } = useSession();
  const cachedInitial = adminClientCache.getData<HistoryItem[]>(SUBMISSION_HISTORY_CACHE_KEY);

  const [history, setHistory] = useState<HistoryItem[]>(() => cachedInitial || []);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(() => !cachedInitial && !adminClientCache.has(SUBMISSION_HISTORY_CACHE_KEY));
  const [isRevalidating, setIsRevalidating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<SubmissionHistoryStatusFilter>('all');
  const [sortBy, setSortBy] = useState<SubmissionHistorySortOption>('date-desc');

  const loading = authStatus === 'loading' || (authStatus === 'authenticated' && isLoadingHistory);

  const fetchHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    setError(null);
    try {
      const res = await fetch('/api/results/history');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load history');
      }
      const loaded = data.history || [];
      adminClientCache.set(SUBMISSION_HISTORY_CACHE_KEY, loaded);
      setHistory(loaded);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error fetching quiz history');
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    if (authStatus === 'authenticated') {
      const cached = adminClientCache.getData<HistoryItem[]>(SUBMISSION_HISTORY_CACHE_KEY);
      if (cached) {
        Promise.resolve().then(() => {
          if (isMounted) {
            setHistory(cached);
            setIsLoadingHistory(false);
            setIsRevalidating(true);
          }
        });
      }

      fetch('/api/results/history')
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Failed to load history');
          }
          if (isMounted) {
            const loaded = data.history || [];
            adminClientCache.set(SUBMISSION_HISTORY_CACHE_KEY, loaded);
            setHistory(loaded);
            setIsLoadingHistory(false);
            setIsRevalidating(false);
          }
        })
        .catch((err: any) => {
          if (isMounted) {
            console.error(err);
            setError(err.message || 'Error fetching quiz history');
            setIsLoadingHistory(false);
            setIsRevalidating(false);
          }
        });
    }

    return () => {
      isMounted = false;
    };
  }, [authStatus]);

  const filteredHistory = useMemo(() => {
    const list = history.filter((item) => {
      const matchesSearch =
        item.testTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.levelId.toLowerCase().includes(searchTerm.toLowerCase());

      if (!matchesSearch) return false;

      if (statusFilter === 'passed') return item.passed;
      if (statusFilter === 'failed') return !item.passed;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'date-desc') {
        const timeA = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
        const timeB = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
        return timeB - timeA;
      }
      if (sortBy === 'date-asc') {
        const timeA = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
        const timeB = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
        return timeA - timeB;
      }
      if (sortBy === 'score-desc') {
        return b.percentage - a.percentage;
      }
      if (sortBy === 'score-asc') {
        return a.percentage - b.percentage;
      }
      return 0;
    });
  }, [history, searchTerm, statusFilter, sortBy]);

  const stats = useMemo((): SubmissionHistoryStats | null => {
    if (history.length === 0) return null;
    const total = history.length;
    const passedCount = history.filter((h) => h.passed).length;
    const passRate = Math.round((passedCount / total) * 100);
    const avgScore = Math.round(
      history.reduce((acc, h) => acc + h.percentage, 0) / total
    );
    const highestScore = Math.max(...history.map((h) => h.percentage));

    return { total, passedCount, passRate, avgScore, highestScore };
  }, [history]);

  const formatDate = useCallback((dateVal: string | Date | null) => {
    if (!dateVal) return 'Unknown Date';
    try {
      const d = new Date(dateVal);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return String(dateVal);
    }
  }, []);

  const handleRefetch = useCallback(() => {
    adminClientCache.invalidate(SUBMISSION_HISTORY_CACHE_KEY);
    return fetchHistory();
  }, [fetchHistory]);

  return {
    authStatus,
    history,
    loading,
    isRevalidating,
    error,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    sortBy,
    setSortBy,
    filteredHistory,
    stats,
    refetch: handleRefetch,
    formatDate
  };
}
