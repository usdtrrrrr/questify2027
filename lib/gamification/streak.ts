// lib/gamification/streak.ts — Calendar-based study streak calculations
import { StreakInfo } from './types';

/**
 * Format a Date to YYYY-MM-DD in local time
 */
export function formatCalendarDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Calculate consecutive daily study streak from a list of submission dates
 */
export function calculateStreak(submissionDates: (string | Date)[]): StreakInfo {
  if (!submissionDates || submissionDates.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      activeDaysCount: 0,
      isActiveToday: false,
      lastActiveDate: null,
      dates: []
    };
  }

  // Deduplicate and sort calendar dates in descending order (newest first)
  const dateSet = new Set<string>();
  for (const raw of submissionDates) {
    if (!raw) continue;
    try {
      const d = new Date(raw);
      if (!isNaN(d.getTime())) {
        dateSet.add(formatCalendarDate(d));
      }
    } catch {}
  }

  const sortedDates = Array.from(dateSet).sort((a, b) => b.localeCompare(a));
  if (sortedDates.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      activeDaysCount: 0,
      isActiveToday: false,
      lastActiveDate: null,
      dates: []
    };
  }

  const todayStr = formatCalendarDate(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = formatCalendarDate(yesterday);

  const isActiveToday = sortedDates.includes(todayStr);
  const lastActiveDate = sortedDates[0];

  // Calculate current streak:
  // Must be active today or yesterday to have an ongoing streak
  let currentStreak = 0;
  if (isActiveToday || sortedDates[0] === yesterdayStr) {
    let checkDate = new Date(isActiveToday ? todayStr : yesterdayStr);
    for (const dStr of sortedDates) {
      const expectedStr = formatCalendarDate(checkDate);
      if (dStr === expectedStr) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else if (dStr < expectedStr) {
        break;
      }
    }
  }

  // Calculate longest streak across all history
  let longestStreak = 0;
  let tempStreak = 0;
  let prevDate: Date | null = null;

  // Traverse sorted chronological (oldest to newest)
  const chronological = [...sortedDates].sort((a, b) => a.localeCompare(b));
  for (const dStr of chronological) {
    const curDate = new Date(dStr);
    if (!prevDate) {
      tempStreak = 1;
    } else {
      const diffTime = curDate.getTime() - prevDate.getTime();
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        tempStreak++;
      } else if (diffDays > 1) {
        tempStreak = 1;
      }
    }
    if (tempStreak > longestStreak) {
      longestStreak = tempStreak;
    }
    prevDate = curDate;
  }

  if (currentStreak > longestStreak) {
    longestStreak = currentStreak;
  }

  return {
    currentStreak,
    longestStreak,
    activeDaysCount: sortedDates.length,
    isActiveToday,
    lastActiveDate,
    dates: sortedDates
  };
}
