// components/admin/attempts/DeleteAttemptModal.tsx — Confirmation modal for deleting single or bulk attempts with flagged protection note
'use client';

import React from 'react';
import { AlertTriangle, Trash2, ShieldCheck, X } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface DeleteAttemptModalProps {
  isOpen: boolean;
  isDeleting: boolean;
  count: number;
  hasFlagged: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteAttemptModal({
  isOpen,
  isDeleting,
  count,
  hasFlagged,
  onClose,
  onConfirm
}: DeleteAttemptModalProps) {
  const { t, locale } = useLanguage();
  const isVi = locale === 'vi';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <Trash2 className="w-6 h-6" />
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <h3 className="text-lg font-black text-slate-900 dark:text-white">
            {t('admin.confirmDeleteTitle') || (isVi ? 'Xác nhận Xóa Cứng Bài Làm' : 'Confirm Hard Deletion')}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            {isVi
              ? `Bạn có chắc chắn muốn xóa vĩnh viễn ${count} bài làm đã chọn khỏi cơ sở dữ liệu? Thao tác này không thể hoàn tác.`
              : `Are you sure you want to permanently delete ${count} selected attempt(s) from the database? This action cannot be reversed.`}
          </p>
        </div>

        {hasFlagged && (
          <div className="p-3.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/60 flex items-start gap-2.5 text-xs text-purple-900 dark:text-purple-300">
            <ShieldCheck className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
            <span>
              {isVi
                ? 'Lưu ý: Các bài làm bị cắm cờ (Flagged) được bảo vệ và sẽ không bị xóa tự động.'
                : 'Notice: Flagged attempts are protected by audit policy and will be preserved unless explicitly targeted.'}
            </span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isVi ? 'Hủy bỏ' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 transition-all cursor-pointer disabled:opacity-50"
          >
            {isDeleting ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
            <span>{isVi ? 'Xóa Vĩnh Viễn' : 'Delete Permanently'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
