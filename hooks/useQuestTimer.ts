// hooks/useQuestTimer.ts — Comprehensive Timer Hook for Test Mode (Countdown & Auto-Submit), Train Mode & Perfect Mode (Stopwatch)
'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { parseDurationMinutes } from '@/lib/utils/duration-formatter';

export interface UseQuestTimerOptions {
  mode: 'test' | 'train' | 'perfect' | null;
  startedAt?: Date | string | null;
  rawDuration?: string | number | null;
  onTimeExpired?: () => void;
  isCompleted?: boolean;
}

export interface UseQuestTimerReturn {
  formattedTime: string;
  secondsRemaining: number;
  secondsElapsed: number;
  isUnderTwoMinutes: boolean;
  isExpired: boolean;
  mode: 'test' | 'train' | 'perfect' | null;
  totalTimeSeconds: number;
  totalDurationSeconds: number;
}

export function useQuestTimer({
  mode,
  startedAt,
  rawDuration,
  onTimeExpired,
  isCompleted = false
}: UseQuestTimerOptions): UseQuestTimerReturn {
  const durationMinutes = useMemo(() => parseDurationMinutes(rawDuration), [rawDuration]);
  const durationMs = useMemo(() => durationMinutes * 60 * 1000, [durationMinutes]);

  const startTimeMs = useMemo(() => {
    if (!startedAt) return null;
    const t = new Date(startedAt).getTime();
    return isNaN(t) ? null : t;
  }, [startedAt]);

  const [now, setNow] = useState<number>(() => Date.now());
  const [initialMountTime] = useState<number>(() => Date.now());
  const hasTriggeredExpiryRef = useRef(false);
  const onTimeExpiredRef = useRef(onTimeExpired);

  useEffect(() => {
    onTimeExpiredRef.current = onTimeExpired;
  }, [onTimeExpired]);

  useEffect(() => {
    if (!mode || isCompleted) return;

    // Tick every 1000ms
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, [mode, isCompleted]);

  // Calculations for Test Mode (Countdown)
  const { secondsRemaining, isExpired, isUnderTwoMinutes } = useMemo(() => {
    if (mode !== 'test') {
      return { secondsRemaining: 0, isExpired: false, isUnderTwoMinutes: false };
    }

    // Anchor strictly to server startedAt if available, fallback to fixed initial mount time
    const effectiveStart = startTimeMs || initialMountTime;
    const deadlineMs = effectiveStart + durationMs;
    const diffMs = deadlineMs - now;
    const remaining = Math.max(0, Math.floor(diffMs / 1000));
    const expired = diffMs <= 0;
    const under2Min = remaining < 120 && remaining > 0;

    return {
      secondsRemaining: remaining,
      isExpired: expired,
      isUnderTwoMinutes: under2Min
    };
  }, [mode, startTimeMs, initialMountTime, now, durationMs]);

  // Handle auto-submit trigger when expired in Test Mode
  useEffect(() => {
    if (mode === 'test' && isExpired && !hasTriggeredExpiryRef.current && !isCompleted) {
      hasTriggeredExpiryRef.current = true;
      if (onTimeExpiredRef.current) {
        onTimeExpiredRef.current();
      }
    }
  }, [mode, isExpired, isCompleted]);

  // Calculations for Train & Perfect Mode (Stopwatch Count-Up)
  const secondsElapsed = useMemo(() => {
    const effectiveStart = startTimeMs || initialMountTime;
    const diffMs = Math.max(0, now - effectiveStart);
    return Math.floor(diffMs / 1000);
  }, [startTimeMs, initialMountTime, now]);

  // Formatted display
  const formattedTime = useMemo(() => {
    if (mode === 'test') {
      const minutes = Math.floor(secondsRemaining / 60);
      const seconds = secondsRemaining % 60;
      return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }

    // Train & Perfect Mode
    const minutes = Math.floor(secondsElapsed / 60);
    const seconds = secondsElapsed % 60;
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      const remainingMin = minutes % 60;
      return `${String(hours).padStart(2, '0')}:${String(remainingMin).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }, [mode, secondsRemaining, secondsElapsed]);

  return {
    formattedTime,
    secondsRemaining,
    secondsElapsed,
    isUnderTwoMinutes,
    isExpired,
    mode,
    totalTimeSeconds: secondsElapsed,
    totalDurationSeconds: Math.floor(durationMs / 1000)
  };
}
