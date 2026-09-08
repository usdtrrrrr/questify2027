// hooks/useBookmarks.ts — Hook for bookmarking questions, querying, and managing review lists
'use client';

import { useState, useEffect, useCallback } from 'react';
import { BookmarkedQuestion, getLocalBookmarks, saveLocalBookmarks } from '@/lib/bookmarks/types';
import { playBookmarkSound } from '@/lib/audio/soundEffects';

export function useBookmarks() {
  const [bookmarks, setBookmarks] = useState<BookmarkedQuestion[]>(() => {
    if (typeof window !== 'undefined') {
      return getLocalBookmarks();
    }
    return [];
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleUpdate = (e: CustomEvent<BookmarkedQuestion[]>) => {
      setBookmarks(e.detail || []);
    };

    window.addEventListener('questify-bookmarks-updated' as any, handleUpdate as any);
    return () => {
      window.removeEventListener('questify-bookmarks-updated' as any, handleUpdate as any);
    };
  }, []);

  const isBookmarked = useCallback((questionId: string) => {
    return bookmarks.some(b => b.questionId === questionId);
  }, [bookmarks]);

  const toggleBookmark = useCallback((question: {
    id: string;
    question_text: string;
    question_type: string;
    category?: string;
    image_url?: string;
  }, levelId: string, testTitle?: string) => {
    playBookmarkSound();
    const existing = getLocalBookmarks();
    const index = existing.findIndex(b => b.questionId === question.id);

    let updated: BookmarkedQuestion[];
    if (index >= 0) {
      // Remove bookmark
      updated = existing.filter(b => b.questionId !== question.id);
    } else {
      // Add bookmark
      const newItem: BookmarkedQuestion = {
        questionId: question.id,
        levelId,
        testTitle,
        questionText: question.question_text,
        questionType: question.question_type,
        category: question.category,
        image_url: question.image_url,
        bookmarkedAt: new Date().toISOString()
      };
      updated = [newItem, ...existing];
    }

    saveLocalBookmarks(updated);
    setBookmarks(updated);
    return index < 0; // returns true if now bookmarked, false if removed
  }, []);

  const removeBookmark = useCallback((questionId: string) => {
    playBookmarkSound();
    const existing = getLocalBookmarks();
    const updated = existing.filter(b => b.questionId !== questionId);
    saveLocalBookmarks(updated);
    setBookmarks(updated);
  }, []);

  const clearAllBookmarks = useCallback(() => {
    saveLocalBookmarks([]);
    setBookmarks([]);
  }, []);

  return {
    bookmarks,
    loading,
    isBookmarked,
    toggleBookmark,
    removeBookmark,
    clearAllBookmarks,
    totalBookmarks: bookmarks.length
  };
}
