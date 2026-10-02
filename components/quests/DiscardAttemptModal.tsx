// components/quests/DiscardAttemptModal.tsx — Confirmation dialog to discard in-progress quest attempt
'use client';

import React from 'react';
import { Trash2, Loader2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface DiscardAttemptModalProps {
  isOpen: boolean;
  isDiscarding: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function DiscardAttemptModal({
  isOpen,
  isDiscarding,
  onClose,
  onConfirm
}: DiscardAttemptModalProps) {
  const { t } = useLanguage();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3 text-red-600 mb-3">
          <div className="p-2.5 bg-red-100 dark:bg-red-950/60 rounded-xl">
            <Trash2 className="w-5 h-5 text-red-600 dark:text-red-400" />
          </div>
          <h4 className="text-lg font-bold text-slate-900 dark:text-white">
            {t('quests.discardModalTitle', undefined, 'Xác nhận hủy bài làm')}
          </h4>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
          {t('quests.discardModalDesc', undefined, 'Bạn có chắc muốn hủy bài làm dở này không? Tiến trình hiện tại sẽ bị xóa.')}
        </p>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isDiscarding}
            className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            {t('quests.discardModalCancel', undefined, 'Hủy bỏ')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDiscarding}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 active:bg-red-800 rounded-xl transition-colors cursor-pointer disabled:opacity-50 shadow-sm"
          >
            {isDiscarding && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{t('quests.discardModalConfirm', undefined, 'Đồng ý')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
