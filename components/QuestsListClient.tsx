/**
 * @file QuestsListClient.tsx
 * @description Renders the list of available quests/tests for the user.
 * Uses QuestCard component for individual items to maintain clean UI code.
 */
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LevelSummary, AttemptRecord } from '@/lib/repository';
import { ModeSelectionModal } from '@/components/ModeSelectionModal';
import { Compass, Clock } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { QuestCard } from '@/components/quests/QuestCard';
import { InProgressQuestCard } from '@/components/quests/InProgressQuestCard';

interface QuestsListClientProps {
  levels: LevelSummary[];
  inProgressAttempts?: AttemptRecord[];
  userRole?: string;
  userId?: string | null;
}

export function QuestsListClient({
  levels,
  inProgressAttempts = [],
  userRole,
  userId
}: QuestsListClientProps) {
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
      {inProgressAttempts && inProgressAttempts.length > 0 && (
        <section className="mb-10" id="in-progress-quests-section">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20 shadow-xs">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-ink dark:text-slate-100 flex items-center gap-2.5">
                  <span>Bài thi đang thực hiện</span>
                  <span className="px-2.5 py-0.5 bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-bold rounded-full">
                    {inProgressAttempts.length}
                  </span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Bạn có bài thi chưa hoàn tất. Chọn tiếp tục để hoàn thành bài làm với các câu đã lưu.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8" id="in-progress-grid">
            {inProgressAttempts.map((attempt) => (
              <InProgressQuestCard key={attempt._id} attempt={attempt} />
            ))}
          </div>

          <div className="pt-6 border-t border-slate-200/90 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-lg font-black text-ink dark:text-slate-200">
              Tất cả bài thi được giao
            </h3>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
              {levels.length} {levels.length === 1 ? 'đề thi' : 'đề thi'}
            </span>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="quests-grid">
        {levels.map((level, index) => (
          <QuestCard
            key={level.id || index}
            level={level}
            userId={userId || null}
            userRole={userRole}
            onStart={handleStartQuest}
            isStarting={startingLevelId === level.id}
            t={t}
            index={index}
          />
        ))}

        {levels.length === 0 && (
          <div className="col-span-1 md:col-span-2 text-center py-16 px-6 bg-white rounded-3xl border-2 border-slate-100 shadow-sm" id="empty-quests-state">
            <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Compass className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-black text-ink mb-2">{t('quests.noTestsFound')}</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
              {t('quests.unauthSubtitle')}
            </p>
            {(userRole === 'educator' || userRole === 'admin') && (
              <button
                type="button"
                id="create-test-from-empty-btn"
                onClick={() => router.push('/educator/tests/new')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 text-white font-bold text-xs rounded-xl shadow-md transition-colors cursor-pointer"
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
