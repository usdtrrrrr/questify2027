// app/api/quests/route.ts — Server-filtered quests catalog & For-You endpoint supporting session and role testing
import { NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/auth-guard';
import { getQuestsCatalogForUser } from '@/lib/utils/quests-catalog';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const auth = await getRequestAuth(req as any);
    if ('error' in auth) return auth.error;
    const { user } = auth;
    const userId = user?.id || null;
    const userEmail = user?.email || null;
    const username = user?.username || null;
    const userRole = user?.role || null;
    const gradeLevel = user?.gradeLevel || null;
    const schoolName = user?.schoolName || null;
    const groups = user?.groups || [];

    const isGuest = !userId && !userEmail;

    const catalog = await getQuestsCatalogForUser({
      userId,
      userEmail,
      username,
      userRole,
      gradeLevel,
      schoolName,
      groups,
      isGuest
    });

    return NextResponse.json({
      success: true,
      role: isGuest ? 'guest' : (userRole || 'user'),
      accessibleCount: catalog.accessibleCount,
      isAdminOrCreator: catalog.isAdminOrCreator,
      quests: catalog.forYouQuests.map((q) => ({
        testId: q.id,
        title: q.name,
        level: q.levelLabel || 'Khác',
        questionCount: q.questionCount,
        duration: q.duration || '40m',
        allowedModes: q.allowedModes || ['train'],
        attemptStatus: q.attemptStatus || 'not_started',
        highestScore: q.highestScore ?? null,
        requiresCode: Boolean(q.requiresCode),
        isPublished: q.isPublished !== false,
        createdAt: q.createdAt || null
      }))
    });
  } catch (error: any) {
    console.error('Failed to get quests catalog:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
