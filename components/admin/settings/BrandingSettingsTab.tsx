'use client';

import { Building } from 'lucide-react';
import { SiteSettings } from '@/lib/types/settings';

interface BrandingSettingsTabProps {
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
}

export function BrandingSettingsTab({ settings, setSettings }: BrandingSettingsTabProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6" id="settings-tab-branding">
      <div className="pb-6 border-b border-gray-100">
        <h2 className="text-lg font-bold text-[#1E1B4B] flex items-center gap-2">
          <Building className="w-5 h-5 text-blue-500" />
          Site Branding & Support Metadata
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Customize the platform organization title, support inbox, and system copyright.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Platform Brand Name</label>
            <input
              type="text"
              value={settings.siteName}
              onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
              placeholder="Questify"
              className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Brand Tagline</label>
            <input
              type="text"
              value={settings.siteTagline}
              onChange={(e) => setSettings({ ...settings, siteTagline: e.target.value })}
              placeholder="Digital Skills Assessment Platform"
              className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Support Contact Email</label>
            <input
              type="email"
              value={settings.supportEmail}
              onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
              placeholder="support@questify.edu"
              className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Footer Copyright Text</label>
            <input
              type="text"
              value={settings.footerText}
              onChange={(e) => setSettings({ ...settings, footerText: e.target.value })}
              placeholder="© 2026 Questify Inc."
              className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
