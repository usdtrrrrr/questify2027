// lib/gamification/badges.ts — Badges, achievements definitions, and evaluation engine
import { Badge, GamificationData, StreakInfo } from './types';
import { calculateStreak } from './streak';

interface SubmissionData {
  _id?: string;
  totalScore?: number;
  maxPossibleScore?: number;
  percentage?: number;
  mode?: string;
  levelId?: string;
  categoryScores?: { category: string; score: number; maxScore: number }[];
  submittedAt?: string | Date;
}

export function evaluateGamification(
  submissions: SubmissionData[],
  bookmarkedCount: number = 0
): GamificationData {
  const validSubmissions = Array.isArray(submissions) ? submissions : [];

  // 1. Calculate streak
  const dates = validSubmissions
    .map(s => s.submittedAt)
    .filter(Boolean) as (string | Date)[];
  const streak: StreakInfo = calculateStreak(dates);

  // 2. Metrics aggregation
  const totalCompleted = validSubmissions.length;
  const trainCount = validSubmissions.filter(s => s.mode === 'train').length;
  const testCount = validSubmissions.filter(s => s.mode !== 'train').length;

  let totalScoreSum = 0;
  let maxScoreSum = 0;
  let perfectScoreCount = 0;
  let passedTestCount = 0;
  const categoriesCovered = new Set<string>();

  for (const s of validSubmissions) {
    const score = Number(s.totalScore) || 0;
    const max = Number(s.maxPossibleScore) || 0;
    totalScoreSum += score;
    maxScoreSum += max;

    const pct = max > 0 ? Math.round((score / max) * 100) : (s.percentage || 0);
    if (pct >= 100 && max > 0) {
      perfectScoreCount++;
    }
    if (pct >= 75) {
      passedTestCount++;
    }

    if (Array.isArray(s.categoryScores)) {
      for (const cat of s.categoryScores) {
        if (cat.category) categoriesCovered.add(cat.category.trim());
      }
    }
  }

  const avgPercentage = validSubmissions.length > 0 && maxScoreSum > 0
    ? Math.round((totalScoreSum / maxScoreSum) * 100)
    : 0;

  // 3. Define Badges with dynamic progress and unlock evaluations
  const badges: Badge[] = [
    {
      id: 'first_quest',
      titleKey: 'gamification.badgeFirstQuestTitle',
      descKey: 'gamification.badgeFirstQuestDesc',
      fallbackTitle: 'First Step',
      fallbackDesc: 'Complete your first interactive quest or practice session.',
      icon: '🎯',
      category: 'dedication',
      tier: 'bronze',
      unlocked: totalCompleted >= 1,
      progress: {
        current: Math.min(totalCompleted, 1),
        max: 1,
        unit: 'quest'
      }
    },
    {
      id: 'streak_3',
      titleKey: 'gamification.badgeStreak3Title',
      descKey: 'gamification.badgeStreak3Desc',
      fallbackTitle: 'On Fire (3-Day Streak)',
      fallbackDesc: 'Complete learning quests for 3 consecutive days.',
      icon: '🔥',
      category: 'streak',
      tier: 'silver',
      unlocked: streak.longestStreak >= 3 || streak.currentStreak >= 3,
      progress: {
        current: Math.min(Math.max(streak.currentStreak, streak.longestStreak), 3),
        max: 3,
        unit: 'days'
      }
    },
    {
      id: 'streak_7',
      titleKey: 'gamification.badgeStreak7Title',
      descKey: 'gamification.badgeStreak7Desc',
      fallbackTitle: 'Unstoppable (7-Day Streak)',
      fallbackDesc: 'Keep an active daily study habit for a full 7-day week.',
      icon: '⚡',
      category: 'streak',
      tier: 'gold',
      unlocked: streak.longestStreak >= 7 || streak.currentStreak >= 7,
      progress: {
        current: Math.min(Math.max(streak.currentStreak, streak.longestStreak), 7),
        max: 7,
        unit: 'days'
      }
    },
    {
      id: 'perfect_score',
      titleKey: 'gamification.badgePerfectScoreTitle',
      descKey: 'gamification.badgePerfectScoreDesc',
      fallbackTitle: 'Centurion (100% Mastery)',
      fallbackDesc: 'Score a perfect 100% on any official graded assessment.',
      icon: '👑',
      category: 'mastery',
      tier: 'gold',
      unlocked: perfectScoreCount >= 1,
      progress: {
        current: Math.min(perfectScoreCount, 1),
        max: 1,
        unit: 'test'
      }
    },
    {
      id: 'scholar_5',
      titleKey: 'gamification.badgeScholar5Title',
      descKey: 'gamification.badgeScholar5Desc',
      fallbackTitle: 'Scholar (5 Quests)',
      fallbackDesc: 'Successfully finish 5 interactive quests.',
      icon: '🎓',
      category: 'dedication',
      tier: 'silver',
      unlocked: totalCompleted >= 5,
      progress: {
        current: Math.min(totalCompleted, 5),
        max: 5,
        unit: 'quests'
      }
    },
    {
      id: 'master_15',
      titleKey: 'gamification.badgeMaster15Title',
      descKey: 'gamification.badgeMaster15Desc',
      fallbackTitle: 'Grand Master (15 Quests)',
      fallbackDesc: 'Complete 15 assessment quests to master digital competencies.',
      icon: '🏆',
      category: 'dedication',
      tier: 'diamond',
      unlocked: totalCompleted >= 15,
      progress: {
        current: Math.min(totalCompleted, 15),
        max: 15,
        unit: 'quests'
      }
    },
    {
      id: 'practice_champ',
      titleKey: 'gamification.badgePracticeChampTitle',
      descKey: 'gamification.badgePracticeChampDesc',
      fallbackTitle: 'Practice Champion',
      fallbackDesc: 'Complete at least 3 practice and training sessions.',
      icon: '🌟',
      category: 'practice',
      tier: 'bronze',
      unlocked: trainCount >= 3,
      progress: {
        current: Math.min(trainCount, 3),
        max: 3,
        unit: 'sessions'
      }
    },
    {
      id: 'category_pioneer',
      titleKey: 'gamification.badgeCategoryPioneerTitle',
      descKey: 'gamification.badgeCategoryPioneerDesc',
      fallbackTitle: 'Polymath (3+ Categories)',
      fallbackDesc: 'Complete assessments spanning 3 or more distinct subject domains.',
      icon: '💡',
      category: 'mastery',
      tier: 'silver',
      unlocked: categoriesCovered.size >= 3,
      progress: {
        current: Math.min(categoriesCovered.size, 3),
        max: 3,
        unit: 'categories'
      }
    },
    {
      id: 'high_flyer',
      titleKey: 'gamification.badgeHighFlyerTitle',
      descKey: 'gamification.badgeHighFlyerDesc',
      fallbackTitle: 'High Flyer (90%+ Avg)',
      fallbackDesc: 'Maintain an overall average accuracy of 90% or higher (min 3 attempts).',
      icon: '🚀',
      category: 'mastery',
      tier: 'gold',
      unlocked: totalCompleted >= 3 && avgPercentage >= 90,
      progress: {
        current: totalCompleted >= 3 ? Math.min(avgPercentage, 100) : 0,
        max: 90,
        unit: '%'
      }
    },
    {
      id: 'bookmark_collector',
      titleKey: 'gamification.badgeBookmarkCollectorTitle',
      descKey: 'gamification.badgeBookmarkCollectorDesc',
      fallbackTitle: 'Curious Mind (Bookmarks)',
      fallbackDesc: 'Save 3 or more tricky questions to your review bookmarks list.',
      icon: '🔖',
      category: 'practice',
      tier: 'bronze',
      unlocked: bookmarkedCount >= 3,
      progress: {
        current: Math.min(bookmarkedCount, 3),
        max: 3,
        unit: 'questions'
      }
    }
  ];

  const unlockedBadgesCount = badges.filter(b => b.unlocked).length;
  const totalBadgesCount = badges.length;

  // 4. Calculate Level & XP
  // Total XP = Total Points Earned + (Unlocked Badges * 100) + (Streak * 25)
  const totalPointsEarned = totalScoreSum;
  const xp = totalPointsEarned + (unlockedBadgesCount * 100) + (streak.currentStreak * 25);

  const XP_PER_LEVEL = 300;
  const levelNumber = Math.max(1, Math.floor(xp / XP_PER_LEVEL) + 1);
  const currentLevelBaseXp = (levelNumber - 1) * XP_PER_LEVEL;
  const nextLevelXp = levelNumber * XP_PER_LEVEL;
  const xpForCurrentLevel = xp - currentLevelBaseXp;
  const xpToNextLevel = XP_PER_LEVEL;

  const levelTitles = [
    'Novice Explorer',
    'Apprentice Thinker',
    'Digital Practitioner',
    'Skilled Analyst',
    'Competency Specialist',
    'Grand Scholar',
    'Master of Knowledge'
  ];
  const levelTitle = levelTitles[Math.min(levelNumber - 1, levelTitles.length - 1)];

  return {
    streak,
    badges,
    unlockedBadgesCount,
    totalBadgesCount,
    totalPointsEarned,
    levelTitle,
    levelNumber,
    xpToNextLevel,
    currentXp: xp,
    xpForCurrentLevel
  };
}
