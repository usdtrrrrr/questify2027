'use client';

import React from 'react';
import { RotateCcw, Save, AlertCircle } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface SettingsFloatingSaveBarProps {
  isDirty: boolean;
  saving: boolean;
  onUndo: () => void;
  onSave: () => void;
}

export function SettingsFloatingSaveBar({
  isDirty,
  saving,
  onUndo,
  onSave
}: SettingsFloatingSaveBarProps) {
  const { t } = useLanguage();

  return (
    <div
      id="settings-floating-save-bar"
      aria-hidden={!isDirty}
      className={`fixed bottom-4 left-4 right-4 z-40 pointer-events-none flex justify-center transition-all duration-300 ease-out motion-reduce:transition-none ${
        isDirty
          ? 'translate-y-0 opacity-100'
          : 'translate-y-16 opacity-0'
      }`}
    >
      <div className="pointer-events-auto w-full max-w-3xl bg-slate-900/95 text-white backdrop-blur-md border border-slate-700/80 rounded-2xl px-4 py-3 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs font-bold text-amber-300">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
          <span>{t('admin.settingsPage.unsavedBar.message')}</span>
        </div>

        <div className="flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            id="undo-settings-btn"
            onClick={onUndo}
            disabled={saving || !isDirty}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 inline-flex items-center gap-1.5 transition-all duration-200 ease-out motion-reduce:transition-none disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('admin.settingsPage.unsavedBar.undoBtn')}</span>
          </button>

          <button
            type="button"
            id="save-settings-btn"
            onClick={onSave}
            disabled={saving || !isDirty}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#4338CA] inline-flex items-center gap-1.5 transition-all duration-200 ease-out motion-reduce:transition-none shadow-sm disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>{t('admin.settingsPage.unsavedBar.savingBtn')}</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>{t('admin.settingsPage.unsavedBar.saveBtn')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
