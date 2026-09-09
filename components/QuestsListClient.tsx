/**
 * @file QuestsListClient.tsx
 * @description Renders the list of available quests/tests for the user.
 * Uses QuestCard component for individual items to maintain clean UI code.
 */
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LevelSummary } from '@/lib/repository';
import { ModeSelectionModal } from '@/components/ModeSelectionModal';
import { Compass } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { QuestCard } from '@/components/quests/QuestCard';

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
                className="inline-flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-xl shadow-md transition-colors cursor-pointer"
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
