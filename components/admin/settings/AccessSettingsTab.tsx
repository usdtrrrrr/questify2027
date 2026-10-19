'use client';

import React from 'react';
import { Users, ChevronDown } from 'lucide-react';
import { SiteSettings } from '@/lib/types/settings';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface AccessSettingsTabProps {
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
}

// Authentication in lib/auth.ts strictly uses username or student code + PIN (not email)
const LOGIN_USES_EMAIL = false;

export function AccessSettingsTab({ settings, setSettings }: AccessSettingsTabProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6" id="settings-tab-access">
      <div className="pb-6 border-b border-gray-100">
        <h2 className="text-lg font-bold text-[#1E1B4B] flex items-center gap-2">
          <Users className="w-5 h-5 text-emerald-500" />
          {t('admin.settingsPage.access.title')}
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          {t('admin.settingsPage.access.subtitle')}
        </p>
      </div>

      <div className={`grid grid-cols-1 ${LOGIN_USES_EMAIL ? 'md:grid-cols-2' : 'max-w-2xl'} gap-6`}>
        <div className="space-y-4">
          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-gray-900">
                {t('admin.settingsPage.access.publicRegTitle')}
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">
                {t('admin.settingsPage.access.publicRegDesc')}
              </div>
            </div>
            <label
              className="relative inline-flex items-center cursor-pointer select-none shrink-0"
              title={t('admin.settingsPage.access.publicRegTooltip')}
            >
              <input
                type="checkbox"
                id="allow-registration-toggle"
                checked={settings.allowRegistration}
                onChange={(e) => setSettings({ ...settings, allowRegistration: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 transition-colors duration-200 ease-out motion-reduce:transition-none after:transition-transform after:duration-200 after:ease-out motion-reduce:after:transition-none peer-checked:bg-[#4F46E5]"></div>
            </label>
          </div>

          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-gray-900">
                {t('admin.settingsPage.access.guestPracticeTitle')}
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">
                {t('admin.settingsPage.access.guestPracticeDesc')}
              </div>
            </div>
            <label
              className="relative inline-flex items-center cursor-pointer select-none shrink-0"
              title={t('admin.settingsPage.access.guestPracticeTooltip')}
            >
              <input
                type="checkbox"
                id="allow-guest-practice-toggle"
                checked={settings.allowGuestPractice}
                onChange={(e) => setSettings({ ...settings, allowGuestPractice: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 transition-colors duration-200 ease-out motion-reduce:transition-none after:transition-transform after:duration-200 after:ease-out motion-reduce:after:transition-none peer-checked:bg-[#4F46E5]"></div>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              {t('admin.settingsPage.access.defaultRoleLabel')}
            </label>
            <div className="relative">
              <select
                value={settings.defaultUserRole}
                onChange={(e) => setSettings({ ...settings, defaultUserRole: e.target.value as any })}
                className="w-full appearance-none pl-3 pr-8 py-2 text-xs font-semibold border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none cursor-pointer bg-white"
              >
                <option value="user">{t('admin.settingsPage.access.roleStudentOption')}</option>
                <option value="educator">{t('admin.settingsPage.access.roleEducatorOption')}</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </div>

        {LOGIN_USES_EMAIL && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {t('admin.settingsPage.access.emailDomainsLabel')}
              </label>
              <p className="text-[11px] text-gray-500 mb-2">
                {t('admin.settingsPage.access.emailDomainsDesc')}
              </p>
              <textarea
                rows={4}
                value={settings.allowedEmailDomains}
                onChange={(e) => setSettings({ ...settings, allowedEmailDomains: e.target.value })}
                placeholder={t('admin.settingsPage.access.emailDomainsPlaceholder')}
                className="w-full text-xs font-mono px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
              ></textarea>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
