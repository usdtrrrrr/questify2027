'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Award, Flame, CheckCircle2, Circle, Loader2, Zap, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { ModalShell } from '@/components/shared/ModalShell';

interface ModeSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  testId?: string;
  levelTitle: string;
  allowedModes?: string[];
}

export function ModeSelectionModal({
  isOpen,
  onClose,
  testId = '',
  levelTitle,
  allowedModes = ['test', 'train']
}: ModeSelectionModalProps) {
  const router = useRouter();
  const { t, locale } = useLanguage();
  const hasTrain = allowedModes.includes('train');
  const hasTest = allowedModes.includes('test');
  const hasPerfect = allowedModes.includes('perfect');

  const [selectedMode, setSelectedMode] = useState<'train' | 'test' | 'perfect' | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  const handleClose = () => {
    setSelectedMode(null);
    setIsStarting(false);
    onClose();
  };

  const handleConfirmStart = async () => {
    if (!selectedMode || isStarting) return;

    try {
      setIsStarting(true);
      const res = await fetch('/api/quest/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ testId, mode: selectedMode })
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

      handleClose();
      router.push(`/quest/${encodeURIComponent(testId)}?attemptId=${data.attemptId}`);
    } catch (err: any) {
      console.error('Error starting attempt:', err);
      handleClose();
      router.push(`/quest/${encodeURIComponent(testId)}`);
    }
  };

  const confirmText = locale === 'vi' ? 'Xác nhận' : 'Confirm';

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={handleClose}
      maxWidth="md"
      icon={<Zap className="w-5 h-5 text-amber-500" />}
      title={levelTitle || t('quests.chooseModeTitle')}
      description={t('quests.chooseModeSubtitle')}
      footer={
        <div className="flex items-center justify-end gap-3 w-full">
          <button
            type="button"
            onClick={handleClose}
            disabled={isStarting}
            className="px-4 py-2.5 font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer text-sm"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={handleConfirmStart}
            disabled={!selectedMode || isStarting}
            id="confirm-start-quest-btn"
            className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer ${
              !selectedMode || isStarting
                ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed shadow-none'
                : 'bg-primary hover:bg-primary/95 text-white shadow-primary/25 active:scale-95'
            }`}
          >
            {isStarting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('common.loading')}</span>
              </>
            ) : (
              <>
                <span>{confirmText}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      }
    >
      {/* 3 Compact Single-Row Mode Cards */}
      <div className="flex flex-col gap-2.5 sm:gap-3 py-1" id="mode-cards-container">
        {/* Train Mode Card */}
        {hasTrain && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => setSelectedMode('train')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedMode('train');
              }
            }}
            id="select-train-mode-card"
            className={`group flex items-center gap-3 p-3 rounded-2xl border-2 transition-all cursor-pointer select-none active:scale-[0.99] ${
              selectedMode === 'train'
                ? 'bg-indigo-50/90 dark:bg-indigo-950/40 border-indigo-600 dark:border-indigo-500 shadow-sm ring-1 ring-indigo-500/30'
                : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-600'
            }`}
          >
            {/* Left Icon */}
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                selectedMode === 'train'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 group-hover:scale-105'
              }`}
            >
              <BookOpen className="w-5 h-5" />
            </div>

            {/* Title & Max 2 lines description */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  {t('quests.startPractice')}
                </span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 shrink-0">
                  {t('quests.modeTrainTitle')}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug mt-0.5">
                {t('quests.modeTrainDesc')}
              </p>
            </div>

            {/* Right radio circle indicator */}
            <div className="shrink-0 pl-1">
              {selectedMode === 'train' ? (
                <CheckCircle2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400 animate-in zoom-in-75 duration-150" />
              ) : (
                <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 group-hover:text-indigo-400 transition-colors" />
              )}
            </div>
          </div>
        )}

        {/* Test Mode Card */}
        {hasTest && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => setSelectedMode('test')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedMode('test');
              }
            }}
            id="select-test-mode-card"
            className={`group flex items-center gap-3 p-3 rounded-2xl border-2 transition-all cursor-pointer select-none active:scale-[0.99] ${
              selectedMode === 'test'
                ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-500 dark:border-amber-500 shadow-sm ring-1 ring-amber-500/30'
                : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700/80 hover:border-amber-300 dark:hover:border-amber-600'
            }`}
          >
            {/* Left Icon */}
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                selectedMode === 'test'
                  ? 'bg-amber-500 text-white'
                  : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 group-hover:scale-105'
              }`}
            >
              <Award className="w-5 h-5" />
            </div>

            {/* Title & Max 2 lines description */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  {t('quests.startTest')}
                </span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 shrink-0">
                  {t('quests.modeTestTitle')}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug mt-0.5">
                {t('quests.modeTestDesc')}
              </p>
            </div>

            {/* Right radio circle indicator */}
            <div className="shrink-0 pl-1">
              {selectedMode === 'test' ? (
                <CheckCircle2 className="w-5 h-5 text-amber-500 animate-in zoom-in-75 duration-150" />
              ) : (
                <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 group-hover:text-amber-400 transition-colors" />
              )}
            </div>
          </div>
        )}

        {/* Perfect Mode Card */}
        {hasPerfect && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => setSelectedMode('perfect')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedMode('perfect');
              }
            }}
            id="select-perfect-mode-card"
            className={`group flex items-center gap-3 p-3 rounded-2xl border-2 transition-all cursor-pointer select-none active:scale-[0.99] ${
              selectedMode === 'perfect'
                ? 'bg-rose-50/90 dark:bg-rose-950/40 border-rose-500 dark:border-rose-500 shadow-sm ring-1 ring-rose-500/30'
                : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700/80 hover:border-rose-300 dark:hover:border-rose-600'
            }`}
          >
            {/* Left Icon */}
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                selectedMode === 'perfect'
                  ? 'bg-rose-600 text-white'
                  : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-400 group-hover:scale-105'
              }`}
            >
              <Flame className="w-5 h-5" />
            </div>

            {/* Title & Max 2 lines description */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  {t('quests.startPerfect')}
                </span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 shrink-0">
                  {t('quests.modePerfectTitle')}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug mt-0.5">
                {t('quests.modePerfectDesc')}
              </p>
            </div>

            {/* Right radio circle indicator */}
            <div className="shrink-0 pl-1">
              {selectedMode === 'perfect' ? (
                <CheckCircle2 className="w-5 h-5 text-rose-600 dark:text-rose-400 animate-in zoom-in-75 duration-150" />
              ) : (
                <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 group-hover:text-rose-400 transition-colors" />
              )}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}

export default ModeSelectionModal;
