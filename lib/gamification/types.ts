// lib/gamification/types.ts — Types for streaks, achievements/badges, and learner gamification

export type BadgeCategory = 'streak' | 'mastery' | 'practice' | 'dedication';

export interface Badge {
  id: string;
  titleKey: string;
  descKey: string;
  fallbackTitle: string;
  fallbackDesc: string;
  icon: string;
  category: BadgeCategory;
  tier: 'bronze' | 'silver' | 'gold' | 'diamond';
  unlocked: boolean;
  unlockedAt?: string | null;
  progress: {
    current: number;
    max: number;
    unit: string;
  };
}

export interface StreakInfo {
  currentStreak: number;
  longestStreak: number;
  activeDaysCount: number;
  isActiveToday: boolean;
  lastActiveDate: string | null;
  dates: string[];
}

export interface GamificationData {
  streak: StreakInfo;
  badges: Badge[];
  unlockedBadgesCount: number;
  totalBadgesCount: number;
  totalPointsEarned: number;
  levelTitle: string;
  levelNumber: number;
  xpToNextLevel: number;
  currentXp: number;
  xpForCurrentLevel: number;
}
