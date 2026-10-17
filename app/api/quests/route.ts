// app/api/quests/route.ts — Server-filtered quests catalog & For-You endpoint supporting session and role testing
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { getQuestsCatalogForUser } from '@/lib/utils/quests-catalog';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    let userId = (session?.user as any)?.id || null;
    let userEmail = session?.user?.email || null;
    let username = (session?.user as any)?.username || null;
    let userRole = (session?.user as any)?.role || null;
    let gradeLevel = (session?.user as any)?.gradeLevel || null;
    let schoolName = (session?.user as any)?.schoolName || null;
    let groups = (session?.user as any)?.groups || [];

    // Support header override for role testing
    if (!userId && req.headers.get('x-test-user-id')) {
      userId = req.headers.get('x-test-user-id');
      userEmail = req.headers.get('x-test-user-email') || userEmail;
      username = req.headers.get('x-test-username') || username;
      userRole = req.headers.get('x-test-user-role') || 'user';
    }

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
    console.error('Error in GET /api/quests:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
