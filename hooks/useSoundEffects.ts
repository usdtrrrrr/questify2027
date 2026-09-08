// hooks/useSoundEffects.ts — React hook for audio toggling and sound effects triggers
'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  isSoundEffectsEnabled,
  setSoundEffectsEnabled,
  playCorrectSound,
  playIncorrectSound,
  playTickSound,
  playQuestCompleteSound,
  playBadgeUnlockedSound,
  playBookmarkSound
} from '@/lib/audio/soundEffects';

export function useSoundEffects() {
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => {
    return isSoundEffectsEnabled();
  });

  useEffect(() => {
    const handleToggle = (e: CustomEvent<boolean>) => {
      setSoundEnabledState(e.detail);
    };

    window.addEventListener('questify-sound-toggle' as any, handleToggle as any);
    return () => {
      window.removeEventListener('questify-sound-toggle' as any, handleToggle as any);
    };
  }, []);

  const toggleSound = useCallback(() => {
    const next = !soundEnabled;
    setSoundEffectsEnabled(next);
    setSoundEnabledState(next);
  }, [soundEnabled]);

  const setSound = useCallback((enabled: boolean) => {
    setSoundEffectsEnabled(enabled);
    setSoundEnabledState(enabled);
  }, []);

  const testSound = useCallback(() => {
    playBadgeUnlockedSound();
  }, []);

  return {
    soundEnabled,
    toggleSound,
    setSound,
    testSound,
    playCorrect: playCorrectSound,
    playIncorrect: playIncorrectSound,
    playTick: playTickSound,
    playQuestComplete: playQuestCompleteSound,
    playBadgeUnlocked: playBadgeUnlockedSound,
    playBookmark: playBookmarkSound
  };
}
