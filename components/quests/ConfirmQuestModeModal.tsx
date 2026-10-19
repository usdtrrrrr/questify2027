// components/quests/ConfirmQuestModeModal.tsx — Short ModalShell confirmation before starting Test ("tính giờ") or Perfect ("sai là làm lại từ đầu") mode
'use client';

import React from 'react';
import { Award, Zap, Clock, RotateCcw, ArrowRight, Loader2 } from 'lucide-react';
import { ModalShell } from '@/components/shared/ModalShell';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import type { LevelSummary } from '@/lib/repository';
import type { QuestPlayMode } from '@/components/quests/QuestCard';

export interface ConfirmQuestModeModalProps {
  isOpen: boolean;
  level: LevelSummary | null;
  mode: Extract<QuestPlayMode, 'test' | 'perfect'> | null;
  isStarting: boolean;
  onClose: () => void;
  onConfirm: (level: LevelSummary, mode: Extract<QuestPlayMode, 'test' | 'perfect'>) => void;
}

export function ConfirmQuestModeModal({
  isOpen,
  level,
  mode,
  isStarting,
  onClose,
  onConfirm
}: ConfirmQuestModeModalProps): React.ReactElement | null {
  const { t } = useLanguage();

  if (!level || !mode) return null;

  const isTestMode = mode === 'test';
  const durationText = level.duration || `40 ${t('quests.minutes')}`;

  const title = isTestMode
    ? t('quests.confirmTestModeTitle')
    : t('quests.confirmPerfectModeTitle');

  const reminderText = isTestMode
    ? t('quests.confirmTestModeDesc', { duration: durationText })
    : t('quests.confirmPerfectModeDesc');

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => {
        if (!isStarting) onClose();
      }}
      maxWidth="sm"
      icon={
        isTestMode ? (
          <Award className="w-5 h-5 text-primary" />
        ) : (
          <Zap className="w-5 h-5 text-purple-600 dark:text-purple-400" />
        )
      }
      title={title}
      description={level.name}
      footer={
        <div className="flex items-center justify-end gap-2.5 w-full">
          <button
            type="button"
            id="confirm-mode-cancel-btn"
            disabled={isStarting}
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            id="confirm-mode-start-btn"
            disabled={isStarting}
            onClick={() => onConfirm(level, mode)}
            className="min-h-[44px] px-5 py-2 rounded-xl text-xs sm:text-sm font-bold text-white bg-primary hover:bg-primary/90 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-xs"
          >
            {isStarting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>{t('common.loading')}</span>
              </>
            ) : (
              <>
                <span>{t('quests.confirmStartNowBtn')}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </>
            )}
          </button>
        </div>
      }
    >
      <div
        id="confirm-quest-mode-content"
        className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed"
      >
        {isTestMode ? (
          <Clock className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
        ) : (
          <RotateCcw className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" aria-hidden="true" />
        )}
        <p className="font-medium">{reminderText}</p>
      </div>
    </ModalShell>
  );
}
