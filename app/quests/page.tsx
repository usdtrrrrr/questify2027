import { repository } from '@/lib/repository';
import { Compass } from 'lucide-react';
import { QuestsListClient } from '@/components/QuestsListClient';

export const dynamic = 'force-dynamic';

export default async function QuestsPage() {
  const levels = await repository.listLevels();

  return (
    <div className="w-full max-w-6xl mx-auto self-center flex flex-col gap-8 pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-indigo-950 rounded-3xl p-8 sm:p-10 text-white relative overflow-hidden shadow-xl border border-indigo-700/50">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 right-10 w-48 h-48 bg-amber-400/10 rounded-full blur-2xl pointer-events-none"></div>
        
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-indigo-200 text-xs font-semibold uppercase tracking-wider mb-4 border border-white/10">
            <Compass className="w-3.5 h-3.5 text-amber-400" />
            Knowledge Quests Catalog
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-3">
            Choose Your Assessment Quest
          </h1>
          <p className="text-indigo-200 text-base sm:text-lg leading-relaxed">
            Select a skill level or test module below to test your real-world digital literacy competencies, earn points, and receive detailed performance analytics.
          </p>
        </div>
      </div>

      {/* Quests List Client */}
      <QuestsListClient levels={levels} />
    </div>
  );
}

