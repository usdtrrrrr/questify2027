'use client';

import React from 'react';
import { Clock, Save } from 'lucide-react';
import { SiteSettings } from '@/lib/types/settings';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface SettingsHeaderProps {
  settings: SiteSettings;
  saving: boolean;
  onSave: () => void;
}

export function SettingsHeader({ settings, saving, onSave }: SettingsHeaderProps) {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-xs" id="settings-header">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-black text-[#1E1B4B] tracking-tight">{t('admin.siteControl')}</h1>
          {settings.maintenanceMode ? (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-100 text-rose-700 border border-rose-200 animate-pulse">
              {t('admin.maintenanceActive')}
            </span>
          ) : (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              {t('admin.systemOperational')}
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500 mt-1">
          {t('admin.siteControlDesc')}
        </p>
        {settings.updatedAt && (
          <div className="flex items-center gap-2 text-[11px] text-gray-400 mt-2 font-mono">
            <Clock className="w-3.5 h-3.5" />
            <span suppressHydrationWarning>
              {t('admin.settingsPage.lastUpdatedBy', {
                date: new Date(settings.updatedAt).toLocaleString(),
                user: settings.updatedBy || t('admin.settingsPage.defaultAdminUser')
              })}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="px-5 py-2.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all duration-200 motion-reduce:transition-none shadow-sm disabled:opacity-50 cursor-pointer"
        >
          {saving ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>{t('admin.settingsPage.unsavedBar.savingBtn')}</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>{t('admin.settingsPage.unsavedBar.saveBtn')}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
