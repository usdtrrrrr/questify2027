'use client';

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
  if (!isOpen) return null;

  const answeredCount = totalQuestions - unansweredIndices.length;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs" id="test-submit-modal">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-xl border border-slate-200/90 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="p-6 sm:p-8 pb-6 text-center border-b border-slate-100 bg-slate-50/50">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4 text-primary">
            <Flag className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-ink mb-2">{t('questRunner.submitModalTitle')}</h2>
          <p className="text-primary font-medium text-sm">
            {t('questRunner.submitModalSubtitle').replace('{answered}', String(answeredCount)).replace('{total}', String(totalQuestions))}
          </p>
        </div>

        {unansweredIndices.length > 0 && (
          <div className="p-6 bg-white overflow-y-auto max-h-48">
            <p className="text-sm font-bold text-slate-600 mb-3">{t('questRunner.unansweredNotice')}</p>
            <div className="flex flex-wrap gap-2">
              {unansweredIndices.map(idx => (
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

        <div className="p-6 bg-paper border-t border-primary/10 flex flex-col sm:flex-row gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-4 font-bold text-primary bg-primary/10 rounded-xl hover:bg-primary/20 transition-colors cursor-pointer"
          >
            {unansweredIndices.length > 0 ? t('questRunner.reviewUnanswered') : t('common.cancel')}
          </button>
          <button
            onClick={onSubmit}
            disabled={submitting}
            className="flex-1 px-6 py-4 font-black text-ink bg-accent rounded-xl hover:bg-accent/90 transition-colors shadow-lg flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? t('questRunner.submittingBtn') : t('questRunner.submitOfficialBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
