// app/quests/page.tsx — Server component rendering the /quests page without the purple hero block
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { getQuestsCatalogForUser } from '@/lib/utils/quests-catalog';
import { QuestsListClient } from '@/components/QuestsListClient';
import { QuestsPageHeader } from '@/components/quests/QuestsPageHeader';

export const dynamic = 'force-dynamic';

export default async function QuestsPage() {
  const session = await getServerSession(authOptions);

  const userId = (session?.user as any)?.id || null;
  const userEmail = session?.user?.email || null;
  const username = (session?.user as any)?.username || null;
  const userRole = (session?.user as any)?.role || 'user';
  const isGuest = !session?.user;

  const catalog = await getQuestsCatalogForUser({
    userId,
    userEmail,
    username,
    userRole: isGuest ? 'guest' : userRole,
    gradeLevel: (session?.user as any)?.gradeLevel,
    schoolName: (session?.user as any)?.schoolName,
    groups: (session?.user as any)?.groups || [],
    isGuest
  });

  return (
    <div className="w-full max-w-6xl mx-auto self-center flex flex-col gap-5 pb-12" id="quests-page">
      <QuestsPageHeader
        accessibleCount={catalog.accessibleCount}
        isAdminOrCreator={catalog.isAdminOrCreator}
      />

      <QuestsListClient
        levels={catalog.levels}
        forYouQuests={catalog.forYouQuests}
        inProgressAttempts={catalog.inProgressAttempts}
        userRole={isGuest ? 'guest' : userRole}
        userId={userId}
        isGuest={isGuest}
        isAdminOrCreator={catalog.isAdminOrCreator}
      />
    </div>
  );
}
