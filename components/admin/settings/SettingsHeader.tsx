'use client';

import { Clock, Save } from 'lucide-react';
import { SiteSettings } from '@/lib/types/settings';

interface SettingsHeaderProps {
  settings: SiteSettings;
  saving: boolean;
  onSave: () => void;
}

export function SettingsHeader({ settings, saving, onSave }: SettingsHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-xs" id="settings-header">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-black text-[#1E1B4B] tracking-tight">Site Settings & Control</h1>
          {settings.maintenanceMode ? (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-100 text-rose-700 border border-rose-200 animate-pulse">
              MAINTENANCE ACTIVE
            </span>
          ) : (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              SYSTEM OPERATIONAL
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500 mt-1">
          Configure system-wide maintenance mode, global announcements, registration policies, and assessment engine defaults.
        </p>
        {settings.updatedAt && (
          <div className="flex items-center gap-2 text-[11px] text-gray-400 mt-2 font-mono">
            <Clock className="w-3.5 h-3.5" />
            <span suppressHydrationWarning>
              Last updated {new Date(settings.updatedAt).toLocaleString()} by {settings.updatedBy || 'admin'}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          id="save-settings-btn"
          onClick={onSave}
          disabled={saving}
          className="px-5 py-2.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all shadow-sm disabled:opacity-50 cursor-pointer"
        >
          {saving ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Save Changes</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
