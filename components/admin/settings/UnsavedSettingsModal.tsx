'use client';

import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { ModalShell } from '@/components/shared/ModalShell';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface UnsavedSettingsModalProps {
  isOpen: boolean;
  onStay: () => void;
  onDiscardAndSwitch: () => void;
}

export function UnsavedSettingsModal({
  isOpen,
  onStay,
  onDiscardAndSwitch
}: UnsavedSettingsModalProps) {
  const { t } = useLanguage();

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onStay}
      maxWidth="sm"
      title={t('admin.settingsPage.unsavedModal.title')}
      description={t('admin.settingsPage.unsavedModal.subtitle')}
      icon={
        <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
          <AlertTriangle className="w-5 h-5" />
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            id="unsaved-modal-stay-btn"
            onClick={onStay}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors duration-200 motion-reduce:transition-none cursor-pointer"
          >
            {t('admin.settingsPage.unsavedModal.stayBtn')}
          </button>
          <button
            type="button"
            id="unsaved-modal-discard-btn"
            onClick={onDiscardAndSwitch}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors duration-200 motion-reduce:transition-none cursor-pointer shadow-xs"
          >
            {t('admin.settingsPage.unsavedModal.discardBtn')}
          </button>
        </div>
      }
    >
      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
        {t('admin.settingsPage.unsavedModal.message')}
      </p>
    </ModalShell>
  );
}
