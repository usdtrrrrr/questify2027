'use client';

import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { ModalShell } from '@/components/shared/ModalShell';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface ConfirmMaintenanceModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmMaintenanceModal({
  isOpen,
  onCancel,
  onConfirm
}: ConfirmMaintenanceModalProps) {
  const { t } = useLanguage();

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onCancel}
      maxWidth="sm"
      title={t('admin.settingsPage.maintenance.confirmModalTitle')}
      description={t('admin.settingsPage.maintenance.confirmModalSubtitle')}
      icon={
        <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
          <ShieldAlert className="w-5 h-5" />
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            id="confirm-maintenance-cancel-btn"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors duration-200 motion-reduce:transition-none cursor-pointer"
          >
            {t('admin.settingsPage.maintenance.confirmCancelBtn')}
          </button>
          <button
            type="button"
            id="confirm-maintenance-enable-btn"
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors duration-200 motion-reduce:transition-none cursor-pointer shadow-xs"
          >
            {t('admin.settingsPage.maintenance.confirmEnableBtn')}
          </button>
        </div>
      }
    >
      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
        {t('admin.settingsPage.maintenance.confirmModalDesc')}
      </p>
    </ModalShell>
  );
}
