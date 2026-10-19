'use client';

import React from 'react';
import { Building } from 'lucide-react';
import { SiteSettings } from '@/lib/types/settings';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface BrandingSettingsTabProps {
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
}

export function BrandingSettingsTab({ settings, setSettings }: BrandingSettingsTabProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6" id="settings-tab-branding">
      <div className="pb-6 border-b border-gray-100">
        <h2 className="text-lg font-bold text-[#1E1B4B] flex items-center gap-2">
          <Building className="w-5 h-5 text-blue-500" />
          {t('admin.settingsPage.branding.title')}
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          {t('admin.settingsPage.branding.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              {t('admin.settingsPage.branding.brandNameLabel')}
            </label>
            <input
              type="text"
              id="branding-site-name-input"
              value={settings.siteName}
              onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
              placeholder={t('admin.settingsPage.branding.brandNamePlaceholder')}
              className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              {t('admin.settingsPage.branding.brandTaglineLabel')}
            </label>
            <input
              type="text"
              id="branding-site-tagline-input"
              value={settings.siteTagline}
              onChange={(e) => setSettings({ ...settings, siteTagline: e.target.value })}
              placeholder={t('admin.settingsPage.branding.brandTaglinePlaceholder')}
              className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              {t('admin.settingsPage.branding.supportEmailLabel')}
            </label>
            <input
              type="email"
              id="branding-support-email-input"
              value={settings.supportEmail}
              onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
              placeholder={t('admin.settingsPage.branding.supportEmailPlaceholder')}
              className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              {t('admin.settingsPage.branding.footerCopyrightLabel')}
            </label>
            <input
              type="text"
              id="branding-footer-text-input"
              value={settings.footerText}
              onChange={(e) => setSettings({ ...settings, footerText: e.target.value })}
              placeholder={t('admin.settingsPage.branding.footerCopyrightPlaceholder')}
              className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
