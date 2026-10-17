// app/page.tsx — Home page redirecting authenticated users to /quests and rendering HomeLandingView for visitors
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { HomeLandingView } from '@/components/home/HomeLandingView';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Digital Skills Assessment Quests | Questify',
  description:
    'Sharpen and evaluate your digital competencies through interactive challenges, vector coloring, image hotspots, and practice tests.'
};

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  if (session?.user) {
    redirect('/quests');
  }

  return <HomeLandingView />;
}
