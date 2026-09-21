'use client';

import { useState, useEffect, useCallback } from 'react';

export function useEducatorTest(id: string) {
  const [loading, setLoading] = useState(true);
  const [test, setTest] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [error, setError] = useState('');

  const fetchTestData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/educator/tests/${id}`);
      const data = await res.json();

      if (res.ok) {
        setTest(data.test);
        setQuestions(data.questions || []);
        setStats(data.stats || null);
      } else {
        setError(data.error || 'Failed to load test details.');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while loading test details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let ignore = false;
    if (!id) return;

    fetch(`/api/educator/tests/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (data.test) {
            setTest(data.test);
            setQuestions(data.questions || []);
            setStats(data.stats || null);
          } else {
            setError(data.error || 'Failed to load test details.');
          }
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error(err);
          setError('An error occurred while loading test details.');
          setLoading(false);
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
        alert('Failed to update published status');
        fetchTestData();
      }
    } catch (err) {
      console.error(err);
      fetchTestData();
    }
  };

  const toggleMode = async (mode: 'train' | 'test') => {
    if (!test) return;
    const currentModes: string[] = Array.isArray(test.allowedModes) && test.allowedModes.length > 0
      ? test.allowedModes
      : ['test'];

    let newModes: string[];
    if (currentModes.includes(mode)) {
      newModes = currentModes.filter(m => m !== mode);
      if (newModes.length === 0) {
        alert('At least one mode (Train Mode or Test Mode) must be selected.');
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
        alert(errData.error || 'Failed to update allowed modes');
        fetchTestData();
      }
    } catch (err) {
      console.error(err);
      fetchTestData();
    }
  };

  const addQuestionToList = (newQuestion: any) => {
    setQuestions((prev) => [...prev, newQuestion]);
  };

  const addQuestionsToList = (newQuestions: any[]) => {
    if (Array.isArray(newQuestions)) {
      setQuestions((prev) => {
        const existingIds = new Set(prev.map(q => q.id || q._id));
        const filtered = newQuestions.filter(q => !existingIds.has(q.id || q._id));
        return [...prev, ...filtered];
      });
    }
    fetchTestData();
  };

  const updateAllowedUsers = (allowedUsers: string[]) => {
    setTest((prev: any) => prev ? { ...prev, allowedUsers } : prev);
  };

  const updateAllowedGroups = (allowedGroupIds: string[]) => {
    setTest((prev: any) => prev ? { ...prev, allowedGroupIds, allowedGroups: allowedGroupIds } : prev);
  };

  return {
    loading,
    test,
    questions,
    stats,
    error,
    refresh: fetchTestData,
    togglePublish,
    toggleMode,
    addQuestionToList,
    addQuestionsToList,
    updateAllowedUsers,
    updateAllowedGroups
  };
}
