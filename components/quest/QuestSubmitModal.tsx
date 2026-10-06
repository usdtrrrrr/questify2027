// components/quest/QuestSubmitModal.tsx — Confirmation modal for official quest submission with fluid open/close transitions
'use client';

import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { Flag } from 'lucide-react';

interface QuestSubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: () => void;
  submitting: boolean;
  totalQuestions: number;
  unansweredIndices: number[];
  onSelectQuestion: (index: number) => void;
}

export function QuestSubmitModal({
  isOpen,
  onClose,
  onSubmit,
  submitting,
  totalQuestions,
  unansweredIndices,
  onSelectQuestion
}: QuestSubmitModalProps) {
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    let animFrame: number | null = null;

    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(true);
      // Trigger entrance transition in next paint frame
      animFrame = requestAnimationFrame(() => {
        setVisible(true);
      });
    } else {
      // Trigger exit transition
      setVisible(false);
      timer = setTimeout(() => {
        setMounted(false);
      }, 130); // Cleanly unmount after exit animation (~120ms)
    }

    return () => {
      if (animFrame !== null) cancelAnimationFrame(animFrame);
      if (timer !== null) clearTimeout(timer);
    };
  }, [isOpen]);

  // Handle ESC key to dismiss modal smoothly
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!mounted) return null;

  const answeredCount = totalQuestions - unansweredIndices.length;

  return (
    <div
      id="test-submit-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs transition-opacity ${
        visible ? 'opacity-100 duration-150 ease-out' : 'opacity-0 duration-120 ease-in'
      }`}
    >
      <div
        className={`bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200/90 dark:border-slate-800 flex flex-col overflow-hidden transition-all transform ${
          visible
            ? 'opacity-100 scale-100 duration-200 ease-out'
            : 'opacity-0 scale-95 duration-120 ease-in'
        }`}
      >
        <div className="p-6 sm:p-8 pb-6 text-center border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4 text-primary">
            <Flag className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-ink mb-2">
            {t('questRunner.submitModalTitle')}
          </h2>
          <p className="text-primary font-medium text-sm">
            {t('questRunner.submitModalSubtitle')
              .replace('{answered}', String(answeredCount))
              .replace('{total}', String(totalQuestions))}
          </p>
        </div>

        {unansweredIndices.length > 0 && (
          <div className="p-6 bg-white dark:bg-slate-900 overflow-y-auto max-h-48">
            <p className="text-sm font-bold text-slate-600 dark:text-slate-300 mb-3">
              {t('questRunner.unansweredNotice')}
            </p>
            <div className="flex flex-wrap gap-2">
              {unansweredIndices.map((idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    onSelectQuestion(idx);
                    onClose();
                  }}
                  className="w-10 h-10 rounded-xl bg-danger/10 text-danger font-bold border-2 border-danger/30 hover:bg-danger/20 hover:text-danger transition-colors flex items-center justify-center cursor-pointer"
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="p-6 bg-paper dark:bg-slate-950/40 border-t border-primary/10 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex-1 px-6 py-4 font-bold text-primary bg-primary/10 rounded-xl hover:bg-primary/20 transition-colors cursor-pointer disabled:opacity-50"
          >
            {unansweredIndices.length > 0 ? t('questRunner.reviewUnanswered') : t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={submitting}
            className="flex-1 px-6 py-4 font-black text-ink bg-accent rounded-xl hover:bg-accent/90 transition-colors shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {submitting ? t('questRunner.submittingBtn') : t('questRunner.submitOfficialBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
