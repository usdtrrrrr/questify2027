'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LevelSummary } from '@/lib/repository';
import { ModeSelectionModal } from '@/components/ModeSelectionModal';
import { ArrowRight, Compass, Sparkles, BookOpen, Award } from 'lucide-react';
import { getCategoryTheme } from '@/lib/utils/category-theme';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface QuestsListClientProps {
  levels: LevelSummary[];
  userRole?: string;
  userId?: string | null;
}

export function QuestsListClient({ levels, userRole, userId }: QuestsListClientProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const [selectedLevel, setSelectedLevel] = useState<LevelSummary | null>(null);
  const [startingLevelId, setStartingLevelId] = useState<string | null>(null);

  const handleStartQuest = async (level: LevelSummary) => {
    const rawModes = level.allowedModes;
    const modes: string[] = (Array.isArray(rawModes) && rawModes.length > 0)
      ? rawModes
      : ['test', 'train'];

    if (modes.length > 1) {
      setSelectedLevel(level);
    } else {
      const targetMode = modes[0] || 'test';
      try {
        setStartingLevelId(level.id);
        const res = await fetch('/api/quest/start', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ levelId: level.id, mode: targetMode })
        });

        let data: any = {};
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          try {
            data = await res.json();
          } catch {
            data = {};
          }
        } else {
          const text = await res.text();
          const cleanMsg = text && !text.trim().startsWith('<') ? text : `Request failed with status ${res.status}`;
          throw new Error(cleanMsg);
        }

        if (!res.ok || !data.success || !data.attemptId) {
          throw new Error(data.error || `Server returned status ${res.status}`);
        }

        router.push(`/quest/${encodeURIComponent(level.id)}?attemptId=${data.attemptId}`);
      } catch (err: any) {
        console.error('Error starting single-mode quest:', err);
        router.push(`/quest/${encodeURIComponent(level.id)}`);
        setStartingLevelId(null);
      }
    }
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="quests-grid">
        {levels.map((level, index) => {
          const levelIdStr = level.id || '';
          const match = levelIdStr.match(/level(\d+)/);
          const levelNum = match ? match[1].padStart(2, '0') : String(index + 1).padStart(2, '0');
          const modes: string[] = (Array.isArray(level.allowedModes) && level.allowedModes.length > 0)
            ? level.allowedModes
            : ['test', 'train'];
          const isDualMode = modes.length > 1;
          const isRestricted = Array.isArray(level.allowedUsers) && level.allowedUsers.length > 0;
          const categoryTheme = getCategoryTheme(level.category);
          const CategoryIcon = categoryTheme.icon;

          return (
            <div
              key={level.id || index}
              id={`quest-card-${level.id}`}
              className="bg-white rounded-3xl border-2 border-indigo-100/80 p-7 flex flex-col hover:border-indigo-400 hover:shadow-lg transition-all duration-200 relative overflow-hidden group"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-amber-400/5 rounded-bl-[100px] pointer-events-none transition-transform group-hover:scale-110"></div>

              <div className="flex items-start justify-between gap-4 mb-4">
                <div className={`w-12 h-12 rounded-2xl ${categoryTheme.lightBg} flex items-center justify-center shadow-sm`}>
                  <CategoryIcon className="w-6 h-6" />
                </div>
                <div className="flex items-center gap-2">
                  {level.createdBy && userId && String(level.createdBy) === String(userId) ? (
                    <span className="px-2.5 py-1 bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
                      ✨ {t('quests.yourTest')}
                    </span>
                  ) : userRole === 'admin' ? (
                    <span className="px-2.5 py-1 bg-purple-50 text-purple-800 border border-purple-200 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
                      🛡️ Admin
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-300 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
                      🔒 {t('quests.assignedToYou')}
                    </span>
                  )}
                  {isDualMode ? (
                    <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-500" />
                      {t('quests.dualModeBadge')}
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold rounded-full uppercase tracking-wider">
                      {modes[0] === 'train' ? t('quests.trainModeOnly') : t('quests.testModeOnly')}
                    </span>
                  )}
                  <span className="px-3 py-1 bg-amber-50 text-amber-900 border border-amber-200/80 text-xs font-black rounded-full uppercase tracking-wider">
                    Level {levelNum}
                  </span>
                </div>
              </div>

              <h2 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
                {level.name}
              </h2>

              <div className="flex flex-wrap items-center gap-2 mb-4">
                {level.category && (
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${categoryTheme.badge}`}>
                    {level.category}
                  </span>
                )}
                <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                  {level.questionCount} {t('quests.questions')}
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
                    {t('quests.passThreshold')}: {level.passingThreshold}%
                  </span>
                )}
              </div>

              {/* Category tag stats */}
              {level.stats && level.stats.length > 0 && (
                <div className="grid grid-cols-2 gap-2 mb-6 mt-1">
                  {level.stats.map((stat: any) => (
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
                  {isDualMode ? t('quests.dualModes') : t('quests.analytics')}
                </span>
                <button
                  type="button"
                  id={`start-quest-btn-${level.id}`}
                  disabled={startingLevelId === level.id}
                  onClick={() => handleStartQuest(level)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-white text-xs font-bold rounded-xl shadow-sm transition-colors cursor-pointer ${
                    startingLevelId === level.id
                      ? 'bg-indigo-400 cursor-not-allowed'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {startingLevelId === level.id ? (
                    <>{t('common.loading')}</>
                  ) : (
                    <>{t('quests.startQuestBtn')} <ArrowRight className="w-3.5 h-3.5" /></>
                  )}
                </button>
              </div>
            </div>
          );
        })}

        {levels.length === 0 && (
          <div className="col-span-1 md:col-span-2 text-center py-16 px-6 bg-white rounded-3xl border-2 border-slate-100 shadow-sm" id="empty-quests-state">
            <div className="w-16 h-16 bg-indigo-50 text-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Compass className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">{t('quests.noTestsFound')}</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
              {t('quests.unauthSubtitle')}
            </p>
            {(userRole === 'educator' || userRole === 'admin') && (
              <button
                type="button"
                id="create-test-from-empty-btn"
                onClick={() => router.push('/educator/tests/new')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition-colors cursor-pointer"
              >
                {t('educator.createTestBtn')}
              </button>
            )}
          </div>
        )}
      </div>

      {selectedLevel && (
        <ModeSelectionModal
          isOpen={!!selectedLevel}
          onClose={() => setSelectedLevel(null)}
          levelId={selectedLevel.id}
          levelTitle={selectedLevel.name}
          allowedModes={(selectedLevel.allowedModes && selectedLevel.allowedModes.length > 0) ? selectedLevel.allowedModes : ['test', 'train']}
        />
      )}
    </>
  );
}
