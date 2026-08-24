import Link from 'next/link';
import { repository } from '@/lib/repository';
import { Compass, Sparkles, Award, BookOpen, CheckCircle, ArrowRight, Layers, Users } from 'lucide-react';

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

      {/* Quests Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {levels.map((level, index) => {
          const levelIdStr = level.id || '';
          const match = levelIdStr.match(/level(\d+)/);
          const levelNum = match ? match[1].padStart(2, '0') : String(index + 1).padStart(2, '0');

          return (
            <div
              key={level.id || index}
              className="bg-white rounded-3xl border-2 border-indigo-100/80 p-7 flex flex-col hover:border-indigo-400 hover:shadow-lg transition-all duration-200 relative overflow-hidden group"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-amber-400/5 rounded-bl-[100px] pointer-events-none transition-transform group-hover:scale-110"></div>
              
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center text-xl font-black shadow-sm">
                  ⚡
                </div>
                <span className="px-3 py-1 bg-amber-50 text-amber-900 border border-amber-200/80 text-xs font-black rounded-full uppercase tracking-wider">
                  Level {levelNum}
                </span>
              </div>

              <h2 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
                {level.name}
              </h2>

              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                  {level.questionCount} Questions
                </span>
                {level.difficulty && (
                  <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg uppercase tracking-wide">
                    {level.difficulty}
                  </span>
                )}
                {level.duration && (
                  <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                    ⏱ {level.duration}
                  </span>
                )}
                {level.passingThreshold !== undefined && (
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                    Pass: {level.passingThreshold}%
                  </span>
                )}
              </div>

              {/* Category tag stats */}
              {level.stats && level.stats.length > 0 && (
                <div className="grid grid-cols-2 gap-2 mb-6 mt-1">
                  {level.stats.map(stat => (
                    <div 
                      key={stat.name} 
                      className="flex justify-between items-center text-xs p-2 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <span className="text-slate-600 font-medium truncate pr-2" title={stat.name}>
                        {stat.name}
                      </span>
                      <span className="font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded text-[11px]">
                        {stat.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-auto pt-5 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Instant Feedback &amp; Review
                </span>
                <Link
                  href={`/quest/${level.id || 'unknown'}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
                >
                  Start Quest <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}

        {levels.length === 0 && (
          <div className="col-span-1 md:col-span-2 text-center py-16 bg-white rounded-3xl border border-slate-200 text-slate-500">
            <Compass className="w-12 h-12 mx-auto text-slate-400 mb-3" />
            <h3 className="text-lg font-bold text-slate-800 mb-1">No Active Quests Found</h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto">
              Please check back soon or log in as an Educator to create new custom tests and question sets.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
