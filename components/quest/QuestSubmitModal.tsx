// components/quest/QuestSubmitModal.tsx — Confirmation modal for official quest submission using ModalShell
'use client';

import React from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { Flag, Loader2 } from 'lucide-react';
import { ModalShell } from '@/components/shared/ModalShell';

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

  const answeredCount = totalQuestions - unansweredIndices.length;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => {
        if (!submitting) onClose();
      }}
      maxWidth="md"
      icon={<Flag className="w-5 h-5 text-primary" />}
      title={t('questRunner.submitModalTitle')}
      description={t('questRunner.submitModalSubtitle', {
        answered: answeredCount,
        total: totalQuestions
      })}
      footer={
        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 w-full">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="w-full sm:w-auto px-5 py-2.5 font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer disabled:opacity-50 text-sm"
          >
            {unansweredIndices.length > 0 ? t('questRunner.reviewUnanswered') : t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={submitting}
            className="w-full sm:w-auto px-6 py-2.5 font-black text-ink bg-accent hover:bg-accent/90 rounded-xl transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 text-sm"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('questRunner.submittingBtn')}</span>
              </>
            ) : (
              <span>{t('questRunner.submitOfficialBtn')}</span>
            )}
          </button>
        </div>
      }
    >
      <div className="space-y-4 py-2">
        {/* Banner summary */}
        <div className="p-4 rounded-2xl bg-primary/5 dark:bg-primary/10 border border-primary/20 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Flag className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {answeredCount === totalQuestions
                ? 'Bạn đã hoàn thành tất cả các câu hỏi!'
                : `Còn ${unansweredIndices.length} câu hỏi chưa trả lời`}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {answeredCount === totalQuestions
                ? 'Kiểm tra lại nếu cần trước khi gửi kết quả chính thức.'
                : 'Bạn có thể quay lại làm tiếp hoặc nộp bài ngay bây giờ.'}
            </p>
          </div>
        </div>

        {/* Unanswered indices list */}
        {unansweredIndices.length > 0 && (
          <div className="pt-2">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2.5 uppercase tracking-wider">
              {t('questRunner.unansweredNotice')}
            </p>
            <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-1">
              {unansweredIndices.map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    onSelectQuestion(idx);
                    onClose();
                  }}
                  className="w-9 h-9 rounded-xl bg-danger/10 text-danger font-bold text-xs border border-danger/30 hover:bg-danger/20 hover:scale-105 active:scale-95 transition-all flex items-center justify-center cursor-pointer"
                  title={`Chuyển đến câu ${idx + 1}`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}

export default QuestSubmitModal;
