// hooks/useGamification.ts — Hook for retrieving and synchronizing user streak & badges
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { GamificationData, Badge } from '@/lib/gamification/types';
import { evaluateGamification } from '@/lib/gamification/badges';
import { getLocalBookmarks } from '@/lib/bookmarks/types';
import { playBadgeUnlockedSound } from '@/lib/audio/soundEffects';

export function useGamification() {
  const { status } = useSession();
  const [data, setData] = useState<GamificationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [newlyUnlockedBadge, setNewlyUnlockedBadge] = useState<Badge | null>(null);

  const fetchGamificationData = useCallback(async () => {
    try {
      const bookmarks = getLocalBookmarks();
      const bookmarksCount = bookmarks.length;

      if (status === 'authenticated') {
        const res = await fetch('/api/profile');
        if (res.ok) {
          const profileData = await res.json();
          if (profileData.gamification) {
            setData(profileData.gamification);
            setLoading(false);
            return;
          }
        }
      }

      // Fallback or guest calculation via results API / local state
      const histRes = await fetch('/api/results/history');
      if (histRes.ok) {
        const histJson = await histRes.json();
        const results = histJson.results || [];
        const evaluated = evaluateGamification(results, bookmarksCount);
        setData(evaluated);
      } else {
        const evaluated = evaluateGamification([], bookmarksCount);
        setData(evaluated);
      }
    } catch {
      const bookmarks = getLocalBookmarks();
      const evaluated = evaluateGamification([], bookmarks.length);
      setData(evaluated);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    let ignore = false;

    async function load() {
      await fetchGamificationData();
    }

    load();

    const handleBookmarkUpdate = () => {
      if (!ignore) {
        fetchGamificationData();
      }
    };

    window.addEventListener('questify-bookmarks-updated' as any, handleBookmarkUpdate);
    return () => {
      ignore = true;
      window.removeEventListener('questify-bookmarks-updated' as any, handleBookmarkUpdate);
    };
  }, [fetchGamificationData]);

  const dismissBadgeCelebration = useCallback(() => {
    setNewlyUnlockedBadge(null);
  }, []);

  const triggerBadgeCelebration = useCallback((badge: Badge) => {
    setNewlyUnlockedBadge(badge);
    playBadgeUnlockedSound();
  }, []);

  return {
    gamification: data,
    loading,
    refetch: fetchGamificationData,
    newlyUnlockedBadge,
    dismissBadgeCelebration,
    triggerBadgeCelebration
  };
}
