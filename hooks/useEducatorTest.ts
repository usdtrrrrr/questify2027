'use client';

import { useState, useEffect, useCallback } from 'react';

export function useEducatorTest(id: string) {
  const [loading, setLoading] = useState(true);
  const [test, setTest] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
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

  const addQuestionToList = (newQuestion: any) => {
    setQuestions((prev) => [...prev, newQuestion]);
  };

  return {
    loading,
    test,
    questions,
    error,
    refresh: fetchTestData,
    togglePublish,
    addQuestionToList
  };
}
