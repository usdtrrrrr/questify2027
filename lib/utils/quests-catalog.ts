// lib/utils/quests-catalog.ts — Shared server-side quests catalog & For-You tab data builder
import { repository, testRepo, resultsRepo, groupRepo, type LevelSummary, type AttemptRecord } from '@/lib/repository';

export interface QuestsUserContext {
  userId?: string | null;
  userEmail?: string | null;
  username?: string | null;
  userRole?: string | null;
  gradeLevel?: string | null;
  schoolName?: string | null;
  groups?: string[];
  isGuest?: boolean;
}

export interface QuestsCatalogResult {
  levels: LevelSummary[];
  forYouQuests: LevelSummary[];
  inProgressAttempts: AttemptRecord[];
  accessibleCount: number;
  isAdminOrCreator: boolean;
  isGuest: boolean;
}

export function deriveLevelLabel(level: LevelSummary): string {
  const tc = (level.testCategory || '').trim();
  if (/level\s*1|lv\s*1/i.test(tc)) return 'Level 1';
  if (/level\s*2|lv\s*2/i.test(tc)) return 'Level 2';
  if (/level\s*3|lv\s*3/i.test(tc)) return 'Level 3';
  if (tc) return tc;

  const tags = Array.isArray(level.tags) ? level.tags : [];
  for (const tag of tags) {
    if (/^(level\s*1|lv\s*1)$/i.test(tag.trim())) return 'Level 1';
    if (/^(level\s*2|lv\s*2)$/i.test(tag.trim())) return 'Level 2';
    if (/^(level\s*3|lv\s*3)$/i.test(tag.trim())) return 'Level 3';
  }

  const idAndName = `${level.id || ''} ${level.name || ''}`;
  if (/level\s*1|lv\s*1/i.test(idAndName)) return 'Level 1';
  if (/level\s*2|lv\s*2/i.test(idAndName)) return 'Level 2';
  if (/level\s*3|lv\s*3/i.test(idAndName)) return 'Level 3';

  return 'Khác';
}

export async function getQuestsCatalogForUser(user: QuestsUserContext): Promise<QuestsCatalogResult> {
  const userId = user.userId || null;
  const userEmail = user.userEmail || null;
  const username = user.username || null;
  const userRole = user.userRole || (user.isGuest ? 'guest' : 'user');
  const isGuest = Boolean(user.isGuest || (!userId && !userEmail && userRole === 'guest'));

  const [allLevels, inProgressAttempts, userResults, studentGroupIds] = await Promise.all([
    repository.listLevels(),
    !isGuest && (userId || userEmail)
      ? resultsRepo.getActiveAttemptsByUser(userId || '', userEmail || undefined)
      : Promise.resolve([]),
    !isGuest && (userId || userEmail)
      ? resultsRepo.getResultsByUser(userId || '', userEmail || undefined)
      : Promise.resolve([]),
    !isGuest && userEmail
      ? groupRepo.getGroupIdsForStudent(userEmail)
      : Promise.resolve([])
  ]);

  // Build map of highest score and completion status per testId
  const bestScoreByTestId = new Map<string, number>();
  for (const r of userResults) {
    const tid = String(r.testId || r.levelId || '').trim();
    if (!tid) continue;
    const total = typeof r.totalScore === 'number' ? r.totalScore : 0;
    const max = typeof r.maxPossibleScore === 'number' && r.maxPossibleScore > 0 ? r.maxPossibleScore : 0;
    const pct = max > 0 ? Math.round((total / max) * 100) : (typeof r.percentage === 'number' ? Math.round(r.percentage) : 0);
    const prev = bestScoreByTestId.get(tid);
    if (prev === undefined || pct > prev) {
      bestScoreByTestId.set(tid, pct);
    }
  }

  const userGroups = [
    ...(Array.isArray(user.groups) ? user.groups : []),
    ...studentGroupIds
  ];

  const accessChecks = await Promise.all(
    allLevels.map(async (level) => {
      const allowed = await testRepo.checkTestAccessAsync(level, {
        userId,
        userEmail,
        username,
        userRole: isGuest ? null : userRole,
        gradeLevel: user.gradeLevel,
        schoolName: user.schoolName,
        groups: userGroups,
        groupIds: studentGroupIds,
        isGuest
      });
      return { level, allowed };
    })
  );

  const accessibleLevels: LevelSummary[] = [];

  for (const { level, allowed } of accessChecks) {
    if (!allowed) continue;

    // Guest only sees public Live tests and only Train mode
    if (isGuest) {
      if (level.isPublished === false || !level.isPublic) continue;
    }

    const bestScore = bestScoreByTestId.get(level.id);
    const hasCompleted = bestScore !== undefined;
    const hasCode = Boolean(
      level.accessCode ||
      (Array.isArray(level.accessCodes) && level.accessCodes.length > 0)
    );
    const requiresCode = hasCode && !level.isPublic;

    const rawModes =
      Array.isArray(level.allowedModes) && level.allowedModes.length > 0
        ? level.allowedModes
        : ['test', 'train'];

    const effectiveModes = isGuest ? ['train'] : rawModes;

    accessibleLevels.push({
      ...level,
      allowedModes: effectiveModes,
      attemptStatus: hasCompleted ? 'completed' : 'not_started',
      highestScore: hasCompleted ? bestScore! : null,
      requiresCode,
      levelLabel: deriveLevelLabel(level)
    });
  }

  // Sort For-You list newest first (createdAt descending)
  const forYouQuests = [...accessibleLevels].sort((a, b) => {
    const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    if (timeB !== timeA) return timeB - timeA;
    return (a.name || '').localeCompare(b.name || '');
  });

  const isAdminOrCreator =
    !isGuest &&
    (userRole === 'admin' ||
      userRole === 'educator' ||
      accessibleLevels.some(
        (l) =>
          (userId && l.createdBy && String(l.createdBy) === String(userId)) ||
          (userEmail && l.creatorEmail && String(l.creatorEmail).toLowerCase() === String(userEmail).toLowerCase())
      ));

  return {
    levels: accessibleLevels,
    forYouQuests,
    inProgressAttempts,
    accessibleCount: accessibleLevels.length,
    isAdminOrCreator,
    isGuest
  };
}
