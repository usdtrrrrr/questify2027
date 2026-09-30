import QuestsPage from '@/app/quests/page';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Digital Skills Assessment Quests | Questify',
  description:
    'Sharpen and evaluate your digital competencies through interactive challenges, vector coloring, image hotspots, and practice tests.'
};

export default function HomePage() {
  return <QuestsPage />;
}
