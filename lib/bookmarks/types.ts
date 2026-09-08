// lib/bookmarks/types.ts — Types and helper functions for review question bookmarks

export interface BookmarkedQuestion {
  questionId: string;
  levelId: string;
  testTitle?: string;
  questionText: string;
  questionType: string;
  category?: string;
  image_url?: string;
  bookmarkedAt: string;
  notes?: string;
}

export const BOOKMARKS_STORAGE_KEY = 'questify_bookmarked_questions';

export function getLocalBookmarks(): BookmarkedQuestion[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalBookmarks(bookmarks: BookmarkedQuestion[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(bookmarks));
    window.dispatchEvent(new CustomEvent('questify-bookmarks-updated', { detail: bookmarks }));
  } catch {}
}
