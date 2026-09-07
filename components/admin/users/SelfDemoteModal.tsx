'use client';

import { AlertTriangle, Loader2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface SelfDemoteModalProps {
  selfDemoteTarget: { userId: string; newRole: string } | null;
  actionLoading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function SelfDemoteModal({
  selfDemoteTarget,
  actionLoading,
  onCancel,
  onConfirm
}: SelfDemoteModalProps) {
  const { t } = useLanguage();

  if (!selfDemoteTarget) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !actionLoading) {
          onCancel();
        }
      }}
    >
      <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
            <AlertTriangle className="w-6 h-6 text-amber-600" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-[#1E1B4B]">{t('admin.changeOwnRoleTitle')}</h3>
            <p className="text-xs text-gray-500 mt-0.5">{t('admin.adminPrivilegeWarning')}</p>
          </div>
        </div>

        <p className="text-sm text-gray-600 leading-relaxed mb-4">
          {t('admin.changeOwnRoleDesc', { role: selfDemoteTarget.newRole.toUpperCase() })}
        </p>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
          <button
            type="button"
            onClick={onCancel}
            disabled={actionLoading}
            className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-50 transition-colors cursor-pointer"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={actionLoading}
            className="px-5 py-2.5 rounded-xl bg-amber-600 text-white font-bold text-sm hover:bg-amber-700 transition-colors shadow-xs inline-flex items-center gap-2 cursor-pointer"
          >
            {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {t('admin.confirmRoleChange')}
          </button>
        </div>
      </div>
    </div>
  );
}
