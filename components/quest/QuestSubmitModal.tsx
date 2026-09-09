'use client';

import { useLanguage } from '@/lib/i18n/LanguageContext';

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
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#1E1B4B]/40 backdrop-blur-sm" id="test-submit-modal">
      <div className="bg-white rounded-[2rem] w-full max-w-lg shadow-2xl border-4 border-[#E0E7FF] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="p-8 pb-6 text-center border-b border-[#E0E7FF]/50 bg-[#F9FAFB]">
          <div className="w-16 h-16 bg-[#EEF2FF] rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl">
            🏁
          </div>
          <h2 className="text-2xl font-black text-[#1E1B4B] mb-2">{t('questRunner.submitModalTitle')}</h2>
          <p className="text-[#6366F1] font-medium text-sm">
            {t('questRunner.submitModalSubtitle').replace('{answered}', String(answeredCount)).replace('{total}', String(totalQuestions))}
          </p>
        </div>

        {unansweredIndices.length > 0 && (
          <div className="p-6 bg-white overflow-y-auto max-h-48">
            <p className="text-sm font-bold text-[#475569] mb-3">{t('questRunner.unansweredNotice')}</p>
            <div className="flex flex-wrap gap-2">
              {unansweredIndices.map(idx => (
                <button
                  key={idx}
                  onClick={() => {
                    onSelectQuestion(idx);
                    onClose();
                  }}
                  className="w-10 h-10 rounded-xl bg-[#FEF2F2] text-[#EF4444] font-bold border-2 border-[#FECACA] hover:bg-[#FECACA] hover:text-[#B91C1C] transition-colors flex items-center justify-center cursor-pointer"
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="p-6 bg-[#F9FAFB] border-t border-[#E0E7FF]/50 flex flex-col sm:flex-row gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-4 font-bold text-[#4F46E5] bg-[#E0E7FF] rounded-xl hover:bg-[#C7D2FE] transition-colors cursor-pointer"
          >
            {unansweredIndices.length > 0 ? t('questRunner.reviewUnanswered') : t('common.cancel')}
          </button>
          <button
            onClick={onSubmit}
            disabled={submitting}
            className="flex-1 px-6 py-4 font-black text-[#1E1B4B] bg-[#FCD34D] rounded-xl hover:bg-[#FBBF24] transition-colors shadow-lg flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? t('questRunner.submittingBtn') : t('questRunner.submitOfficialBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
