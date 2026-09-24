'use client';

import { useState, useEffect, useCallback } from 'react';
import { adminClientCache } from '@/lib/cache/adminClientCache';

interface CachedTestDetail {
  test: any;
  questions: any[];
  stats: any;
}

export function useEducatorTest(id: string) {
  const cacheKey = id ? `educator:test:${id}` : '';
  const cachedInitial = cacheKey ? adminClientCache.getData<CachedTestDetail>(cacheKey) : null;

  const [loading, setLoading] = useState<boolean>(() => !cachedInitial && (!cacheKey || !adminClientCache.has(cacheKey)));
  const [isRevalidating, setIsRevalidating] = useState<boolean>(false);
  const [test, setTest] = useState<any>(() => cachedInitial?.test || null);
  const [questions, setQuestions] = useState<any[]>(() => cachedInitial?.questions || []);
  const [stats, setStats] = useState<any>(() => cachedInitial?.stats || null);
  const [error, setError] = useState('');
  const [alertModal, setAlertModal] = useState<{
    isOpen: boolean;
    title?: string;
    message: string;
    type?: 'error' | 'warning' | 'info' | 'success';
  } | null>(null);

  const closeAlertModal = () => setAlertModal(null);

  const fetchTestData = useCallback(async () => {
    if (!id) return;
    const currentCacheKey = `educator:test:${id}`;
    if (!adminClientCache.has(currentCacheKey)) {
      setLoading(true);
    } else {
      setIsRevalidating(true);
    }
    setError('');
    try {
      const res = await fetch(`/api/educator/tests/${id}`);
      const data = await res.json();

      if (res.ok) {
        setTest(data.test);
        setQuestions(data.questions || []);
        setStats(data.stats || null);
        adminClientCache.set(currentCacheKey, {
          test: data.test,
          questions: data.questions || [],
          stats: data.stats || null
        });
      } else {
        setError(data.error || 'Failed to load test details.');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while loading test details.');
    } finally {
      setLoading(false);
      setIsRevalidating(false);
    }
  }, [id]);

  useEffect(() => {
    let ignore = false;
    if (!id) return;

    const currentKey = `educator:test:${id}`;
    const cached = adminClientCache.getData<CachedTestDetail>(currentKey);

    Promise.resolve().then(() => {
      if (!ignore && cached) {
        setTest(cached.test);
        setQuestions(cached.questions || []);
        setStats(cached.stats || null);
        setLoading(false);
        setIsRevalidating(true);
      }
    });

    fetch(`/api/educator/tests/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (data.test) {
            setTest(data.test);
            setQuestions(data.questions || []);
            setStats(data.stats || null);
            adminClientCache.set(currentKey, {
              test: data.test,
              questions: data.questions || [],
              stats: data.stats || null
            });
          } else {
            setError(data.error || 'Failed to load test details.');
          }
          setLoading(false);
          setIsRevalidating(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error(err);
          setError('An error occurred while loading test details.');
          setLoading(false);
          setIsRevalidating(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  const togglePublish = async () => {
    if (!test) return;
    const newStatus = !test.is_published;
    setTest((prev: any) => ({ ...prev, is_published: newStatus }));

    try {
      const res = await fetch(`/api/educator/tests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_published: newStatus })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setAlertModal({
          isOpen: true,
          title: 'Error',
          message: errData.error || 'Failed to update published status',
          type: 'error'
        });
        fetchTestData();
      } else {
        adminClientCache.invalidate(`educator:test:${id}`);
        adminClientCache.invalidatePrefix('educator:tests');
        adminClientCache.invalidatePrefix('admin:tests');
      }
    } catch (err) {
      console.error(err);
      fetchTestData();
    }
  };

  const toggleMode = async (mode: 'train' | 'test' | 'perfect') => {
    if (!test) return;
    const currentModes: string[] = Array.isArray(test.allowedModes) && test.allowedModes.length > 0
      ? test.allowedModes
      : ['test'];

    let newModes: string[];
    if (currentModes.includes(mode)) {
      newModes = currentModes.filter(m => m !== mode);
      if (newModes.length === 0) {
        setAlertModal({
          isOpen: true,
          title: 'Warning',
          message: 'At least one mode (Train, Test, or Perfect Mode) must be selected.',
          type: 'warning'
        });
        return;
      }
    } else {
      newModes = [...currentModes, mode];
    }

    setTest((prev: any) => ({ ...prev, allowedModes: newModes }));

    try {
      const res = await fetch(`/api/educator/tests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allowedModes: newModes })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setAlertModal({
          isOpen: true,
          title: 'Error',
          message: errData.error || 'Failed to update allowed modes',
          type: 'error'
        });
        fetchTestData();
      } else {
        adminClientCache.invalidate(`educator:test:${id}`);
        adminClientCache.invalidatePrefix('educator:tests');
        adminClientCache.invalidatePrefix('admin:tests');
      }
    } catch (err) {
      console.error(err);
      fetchTestData();
    }
  };

  const addQuestionToList = (newQuestion: any) => {
    setQuestions((prev) => {
      const updated = [...prev, newQuestion];
      if (id) {
        adminClientCache.set(`educator:test:${id}`, {
          test,
          questions: updated,
          stats
        });
      }
      return updated;
    });
    adminClientCache.invalidatePrefix('educator:tests');
    adminClientCache.invalidatePrefix('admin:tests');
  };

  const addQuestionsToList = (newQuestions: any[]) => {
    if (Array.isArray(newQuestions)) {
      setQuestions((prev) => {
        const existingIds = new Set(prev.map(q => q.id || q._id));
        const filtered = newQuestions.filter(q => !existingIds.has(q.id || q._id));
        const updated = [...prev, ...filtered];
        if (id) {
          adminClientCache.set(`educator:test:${id}`, {
            test,
            questions: updated,
            stats
          });
        }
        return updated;
      });
    }
    adminClientCache.invalidatePrefix('educator:tests');
    adminClientCache.invalidatePrefix('admin:tests');
    fetchTestData();
  };

  const updateAllowedUsers = (allowedUsers: string[]) => {
    setTest((prev: any) => {
      const updated = prev ? { ...prev, allowedUsers } : prev;
      if (id && updated) {
        adminClientCache.set(`educator:test:${id}`, {
          test: updated,
          questions,
          stats
        });
      }
      return updated;
    });
    adminClientCache.invalidatePrefix('educator:tests');
  };

  const updateAllowedGroups = (allowedGroupIds: string[]) => {
    setTest((prev: any) => {
      const updated = prev ? { ...prev, allowedGroupIds, allowedGroups: allowedGroupIds } : prev;
      if (id && updated) {
        adminClientCache.set(`educator:test:${id}`, {
          test: updated,
          questions,
          stats
        });
      }
      return updated;
    });
    adminClientCache.invalidatePrefix('educator:tests');
  };

  const updateQuestionInList = (updatedQuestion: any) => {
    const qId = updatedQuestion._id || updatedQuestion.id;
    setQuestions((prev) => {
      const updated = prev.map((q) => (q._id === qId || q.id === qId ? { ...q, ...updatedQuestion } : q));
      if (id) {
        adminClientCache.set(`educator:test:${id}`, {
          test,
          questions: updated,
          stats
        });
      }
      return updated;
    });
    adminClientCache.invalidatePrefix('educator:tests');
    adminClientCache.invalidatePrefix('admin:tests');
  };

  const deleteQuestionFromList = (questionId: string) => {
    setQuestions((prev) => {
      const updated = prev.filter((q) => q._id !== questionId && q.id !== questionId);
      if (id) {
        adminClientCache.set(`educator:test:${id}`, {
          test,
          questions: updated,
          stats
        });
      }
      return updated;
    });
    adminClientCache.invalidatePrefix('educator:tests');
    adminClientCache.invalidatePrefix('admin:tests');
  };

  return {
    loading,
    isRevalidating,
    test,
    questions,
    stats,
    error,
    refresh: fetchTestData,
    togglePublish,
    toggleMode,
    addQuestionToList,
    addQuestionsToList,
    updateQuestionInList,
    deleteQuestionFromList,
    updateAllowedUsers,
    updateAllowedGroups,
    alertModal,
    setAlertModal,
    closeAlertModal
  };
}
