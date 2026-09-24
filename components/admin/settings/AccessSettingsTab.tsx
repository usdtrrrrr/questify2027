'use client';

import { Users, ChevronDown } from 'lucide-react';
import { SiteSettings } from '@/lib/types/settings';

interface AccessSettingsTabProps {
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
}

export function AccessSettingsTab({ settings, setSettings }: AccessSettingsTabProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6" id="settings-tab-access">
      <div className="pb-6 border-b border-gray-100">
        <h2 className="text-lg font-bold text-[#1E1B4B] flex items-center gap-2">
          <Users className="w-5 h-5 text-emerald-500" />
          Registration & Access Policies
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Control how new students and instructors create accounts and access testing content.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-gray-900">Public Self-Registration</div>
              <div className="text-[11px] text-gray-500">Allow new users to sign up via public registration form</div>
            </div>
            <input
              type="checkbox"
              checked={settings.allowRegistration}
              onChange={(e) => setSettings({ ...settings, allowRegistration: e.target.checked })}
              className="w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
            />
          </div>

          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-gray-900">Guest Quest Practice</div>
              <div className="text-[11px] text-gray-500">Allow unauthenticated visitors to try sample training questions</div>
            </div>
            <input
              type="checkbox"
              checked={settings.allowGuestPractice}
              onChange={(e) => setSettings({ ...settings, allowGuestPractice: e.target.checked })}
              className="w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Default Role Assigned on Signup</label>
            <div className="relative">
              <select
                value={settings.defaultUserRole}
                onChange={(e) => setSettings({ ...settings, defaultUserRole: e.target.value as any })}
                className="w-full appearance-none pl-3 pr-8 py-2 text-xs font-semibold border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none cursor-pointer bg-white"
              >
                <option value="user">User / Student</option>
                <option value="educator">Educator</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Allowed Email Domains Whitelist (Optional)
            </label>
            <p className="text-[11px] text-gray-500 mb-2">
              Restrict registration to specific educational institutions or organization domains (comma-separated). Leave empty to allow any valid email.
            </p>
            <textarea
              rows={4}
              value={settings.allowedEmailDomains}
              onChange={(e) => setSettings({ ...settings, allowedEmailDomains: e.target.value })}
              placeholder="e.g. school.edu, district.k12.or.us, university.ac.uk"
              className="w-full text-xs font-mono px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
            ></textarea>
          </div>
        </div>
      </div>
    </div>
  );
}
