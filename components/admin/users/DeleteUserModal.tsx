'use client';

import { AlertTriangle, AlertCircle, Mail, Trash2, Loader2, X } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface DeleteUserModalProps {
  userToDelete: { id: string; email: string } | null;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteUserModal({
  userToDelete,
  isDeleting,
  onClose,
  onConfirm
}: DeleteUserModalProps) {
  const { t } = useLanguage();

  if (!userToDelete) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) {
          onClose();
        }
      }}
    >
      <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shrink-0">
              <AlertTriangle className="w-6 h-6 text-rose-600" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-[#1E1B4B]">{t('admin.deleteAccountTitle')}</h3>
              <p className="text-xs text-gray-500 mt-0.5">{t('admin.deleteAccountSub')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!isDeleting) onClose();
            }}
            disabled={isDeleting}
            className="text-gray-400 hover:text-gray-600 p-1.5 rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="mt-5 space-y-4">
          <p className="text-sm text-gray-600 leading-relaxed">
            {t('admin.deleteConfirmQuestion')}
          </p>

          <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 break-all font-mono flex items-center gap-2.5">
            <Mail className="w-4 h-4 text-gray-400 shrink-0" />
            <span>{userToDelete.email}</span>
          </div>

          {/* Sub-text / Warning Badge */}
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold leading-relaxed">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>
              {t('admin.deleteWarning')}
            </span>
          </div>
        </div>

        {/* Actions / Footer */}
        <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-50 hover:border-gray-400 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="px-5 py-2.5 rounded-xl bg-rose-600 text-white font-bold text-sm hover:bg-rose-700 active:bg-rose-800 transition-colors shadow-xs inline-flex items-center gap-2 disabled:opacity-75 disabled:cursor-wait cursor-pointer"
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('admin.deletingAccount')}</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                <span>{t('admin.deleteAccount')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
