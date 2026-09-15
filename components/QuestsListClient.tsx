/**
 * @file QuestsListClient.tsx
 * @description Renders the list of available quests/tests for the user.
 * Uses QuestCard component for individual items to maintain clean UI code.
 */
'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LevelSummary, AttemptRecord } from '@/lib/repository';
import { ModeSelectionModal } from '@/components/ModeSelectionModal';
import { Compass, Clock, KeyRound, Loader2, ArrowRight, AlertCircle, CheckCircle2, X } from 'lucide-react';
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
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Track deleted attempt IDs to optimistically remove them without page reload
  const [deletedAttemptIds, setDeletedAttemptIds] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const attempts = useMemo(() => {
    return inProgressAttempts.filter((item) => !deletedAttemptIds.includes(item._id));
  }, [inProgressAttempts, deletedAttemptIds]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => {
      setToastMessage(null);
    }, 3500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const handleAttemptDiscarded = (attemptId: string) => {
    setDeletedAttemptIds((prev) => [...prev, attemptId]);
    setToastMessage('Đã hủy bài làm dở');
  };

  // Calculate unique available tags across all levels
  const availableTags = useMemo(() => {
    const tagsSet = new Set<string>();
    levels.forEach((level) => {
      if (Array.isArray(level.tags)) {
        level.tags.forEach((tag) => {
          if (typeof tag === 'string' && tag.trim().length > 0) {
            tagsSet.add(tag.trim());
          }
        });
      }
    });
    return Array.from(tagsSet);
  }, [levels]);

  // Filter levels based on selectedTag
  const filteredLevels = useMemo(() => {
    if (!selectedTag) return levels;
    return levels.filter(
      (level) => Array.isArray(level.tags) && level.tags.includes(selectedTag)
    );
  }, [levels, selectedTag]);

  // Access Code Joining States
  const [joinCode, setJoinCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = joinCode.trim();
    if (!cleanCode) {
      setJoinError('Vui lòng nhập mã truy cập.');
      return;
    }

    try {
      setIsJoining(true);
      setJoinError(null);

      const res = await fetch('/api/quest/join-by-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ code: cleanCode })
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

      if (!res.ok || !data.success || (!data.testId && !data.levelId)) {
        throw new Error(data.error || 'Mã truy cập không hợp lệ hoặc đã hết hạn.');
      }

      const targetTestId = data.testId || data.levelId;
      router.push(`/quest/${encodeURIComponent(targetTestId)}?code=${encodeURIComponent(cleanCode)}`);
    } catch (err: any) {
      console.error('Error joining quest by code:', err);
      setJoinError(err.message || 'Mã truy cập không tồn tại hoặc đã hết hạn.');
    } finally {
      setIsJoining(false);
    }
  };

  const handleStartQuest = async (level: LevelSummary) => {
    const rawModes = level.allowedModes;
    const modes: string[] = (Array.isArray(rawModes) && rawModes.length > 0)
      ? rawModes
      : ['test', 'train'];

    const testId = level.id;

    if (modes.length > 1) {
      setSelectedLevel(level);
    } else {
      const targetMode = modes[0] || 'test';
      try {
        setStartingLevelId(testId);
        const res = await fetch('/api/quest/start', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ testId, levelId: testId, mode: targetMode })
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

        router.push(`/quest/${encodeURIComponent(testId)}?attemptId=${data.attemptId}`);
      } catch (err: any) {
        console.error('Error starting single-mode quest:', err);
        router.push(`/quest/${encodeURIComponent(testId)}`);
        setStartingLevelId(null);
      }
    }
  };

  return (
    <>
      {attempts && attempts.length > 0 && (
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
                    {attempts.length}
                  </span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Bạn có bài thi chưa hoàn tất. Chọn tiếp tục để hoàn thành bài làm với các câu đã lưu.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8" id="in-progress-grid">
            {attempts.map((attempt) => (
              <InProgressQuestCard
                key={attempt._id}
                attempt={attempt}
                onDiscardSuccess={handleAttemptDiscarded}
              />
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

      {/* Banner Nhập Mã Bài Thi (Access Code) */}
      <section
        id="join-by-code-banner"
        className="mb-8 p-5 sm:p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs transition-all"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary dark:bg-primary/20 flex items-center justify-center shrink-0 border border-primary/20 shadow-xs">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-ink dark:text-slate-100 flex items-center gap-2">
                Bạn có mã bài thi?
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Nhập mã bài thi được cấp để vào phòng thi và bắt đầu làm bài ngay.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleJoinByCode}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto"
          >
            <div className="relative flex-1 sm:w-64">
              <input
                type="text"
                id="join-code-input"
                value={joinCode}
                onChange={(e) => {
                  setJoinCode(e.target.value);
                  if (joinError) setJoinError(null);
                }}
                placeholder="Ví dụ: MATH-101"
                disabled={isJoining}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-ink dark:text-slate-100 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60"
              />
            </div>
            <button
              type="submit"
              id="join-code-submit-btn"
              disabled={isJoining || !joinCode.trim()}
              className="px-5 py-2.5 bg-primary hover:bg-primary/90 text-white text-sm font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shrink-0 cursor-pointer"
            >
              {isJoining ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang kiểm tra...</span>
                </>
              ) : (
                <>
                  <span>Vào thi</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {joinError && (
          <div
            id="join-code-error-msg"
            className="mt-3.5 pt-3 border-t border-danger/10 text-xs sm:text-sm font-semibold text-danger flex items-center gap-2 animate-in fade-in"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{joinError}</span>
          </div>
        )}
      </section>

      {/* Filter Bar */}
      {availableTags.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2" id="quest-tags-filter-bar">
          <button
            type="button"
            onClick={() => setSelectedTag(null)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              selectedTag === null
                ? 'bg-primary text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Tất cả
          </button>
          {availableTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                selectedTag === tag
                  ? 'bg-primary text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="quests-grid">
        {filteredLevels.map((level, index) => (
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

        {filteredLevels.length === 0 && (
          <div className="col-span-1 md:col-span-2 text-center py-16 px-6 bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-100 dark:border-slate-800 shadow-sm" id="empty-quests-state">
            <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Compass className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-black text-ink dark:text-slate-100 mb-2">{t('quests.noTestsFound')}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-6 leading-relaxed">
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
          testId={selectedLevel.id}
          levelId={selectedLevel.id}
          levelTitle={selectedLevel.name}
          allowedModes={(selectedLevel.allowedModes && selectedLevel.allowedModes.length > 0) ? selectedLevel.allowedModes : ['test', 'train']}
        />
      )}

      {/* Toast Feedback Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl text-sm font-semibold flex items-center gap-3 bg-emerald-50 text-emerald-900 border border-emerald-200 dark:bg-emerald-950/90 dark:text-emerald-200 dark:border-emerald-800 shadow-xl transition-all animate-in slide-in-from-bottom-5 duration-200"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="p-1 text-emerald-700 hover:text-emerald-900 dark:text-emerald-300 dark:hover:text-emerald-100 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
}

