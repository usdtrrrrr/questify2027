'use client';

import { Sparkles, Wrench } from 'lucide-react';
import { SiteSettings } from '@/lib/types/settings';

interface MaintenanceSettingsTabProps {
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
}

export function MaintenanceSettingsTab({ settings, setSettings }: MaintenanceSettingsTabProps) {
  const handlePresetMaintenance = (preset: 'upgrade' | 'break' | 'emergency') => {
    if (preset === 'upgrade') {
      setSettings((prev) => ({
        ...prev,
        maintenanceMode: true,
        maintenanceTitle: 'Scheduled System Upgrade in Progress',
        maintenanceMessage: 'Questify is undergoing scheduled database upgrades to enhance interactive question responsiveness. Public access will return shortly.'
      }));
    } else if (preset === 'break') {
      setSettings((prev) => ({
        ...prev,
        maintenanceMode: true,
        maintenanceTitle: 'Midterm Maintenance Window',
        maintenanceMessage: 'The assessment server is temporarily closed for routine test database maintenance between exam cycles.'
      }));
    } else if (preset === 'emergency') {
      setSettings((prev) => ({
        ...prev,
        maintenanceMode: true,
        maintenanceTitle: 'Emergency Maintenance in Progress',
        maintenanceMessage: 'Our engineering team is actively addressing platform connectivity. We apologize for the interruption and will be back online as soon as possible.'
      }));
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6" id="settings-tab-maintenance">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
        <div>
          <h2 className="text-lg font-bold text-[#1E1B4B] flex items-center gap-2">
            <Wrench className="w-5 h-5 text-amber-500" />
            Maintenance Mode Control
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            When enabled, visitors and student users see a maintenance screen. Administrators and authorized roles maintain full bypass access.
          </p>
        </div>

        {/* Toggle Switch */}
        <label className="relative inline-flex items-center cursor-pointer select-none">
          <input
            type="checkbox"
            checked={settings.maintenanceMode}
            onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
            className="sr-only peer"
          />
          <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-rose-600"></div>
          <span className="ml-3 text-xs font-bold text-gray-900">
            {settings.maintenanceMode ? 'Maintenance Enabled' : 'Disabled (Live)'}
          </span>
        </label>
      </div>

      {/* Quick Presets */}
      <div className="p-4 bg-amber-50/60 rounded-xl border border-amber-200/80">
        <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5 mb-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-700" />
          Quick Maintenance Presets:
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handlePresetMaintenance('upgrade')}
            className="px-3 py-1.5 bg-white hover:bg-amber-100/80 border border-amber-300 rounded-lg text-xs font-semibold text-amber-900 transition-colors cursor-pointer"
          >
            Database Upgrade
          </button>
          <button
            type="button"
            onClick={() => handlePresetMaintenance('break')}
            className="px-3 py-1.5 bg-white hover:bg-amber-100/80 border border-amber-300 rounded-lg text-xs font-semibold text-amber-900 transition-colors cursor-pointer"
          >
            Midterm Exam Window
          </button>
          <button
            type="button"
            onClick={() => handlePresetMaintenance('emergency')}
            className="px-3 py-1.5 bg-white hover:bg-rose-100/80 border border-rose-300 rounded-lg text-xs font-semibold text-rose-900 transition-colors cursor-pointer"
          >
            Emergency Patch
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Maintenance Heading</label>
            <input
              type="text"
              value={settings.maintenanceTitle}
              onChange={(e) => setSettings({ ...settings, maintenanceTitle: e.target.value })}
              placeholder="System Under Scheduled Maintenance"
              className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Estimated Return Time (Optional)</label>
            <input
              type="datetime-local"
              value={
                settings.maintenanceEstimatedEndTime
                  ? new Date(settings.maintenanceEstimatedEndTime).toISOString().slice(0, 16)
                  : ''
              }
              onChange={(e) =>
                setSettings({
                  ...settings,
                  maintenanceEstimatedEndTime: e.target.value ? new Date(e.target.value).toISOString() : ''
                })
              }
              className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
            />
            {settings.maintenanceEstimatedEndTime && (
              <button
                type="button"
                onClick={() => setSettings({ ...settings, maintenanceEstimatedEndTime: '' })}
                className="text-[11px] font-bold text-rose-600 hover:underline mt-1 cursor-pointer"
              >
                Clear estimated time
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">Bypass Permissions</label>
            <div className="space-y-2 bg-gray-50 p-3 rounded-xl border border-gray-200">
              <label className="flex items-center gap-2 text-xs font-semibold text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.maintenanceAllowedRoles.includes('admin')}
                  disabled
                  className="rounded border-gray-300 text-indigo-600"
                />
                <span>Administrators (Always bypassed)</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.maintenanceAllowedRoles.includes('educator')}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? [...settings.maintenanceAllowedRoles, 'educator']
                      : settings.maintenanceAllowedRoles.filter((r) => r !== 'educator');
                    setSettings({ ...settings, maintenanceAllowedRoles: next as any });
                  }}
                  className="rounded border-gray-300 text-indigo-600 cursor-pointer"
                />
                <span>Allow Educators to access test creators during maintenance</span>
              </label>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">Downtime Message to Students & Visitors</label>
          <textarea
            rows={7}
            value={settings.maintenanceMessage}
            onChange={(e) => setSettings({ ...settings, maintenanceMessage: e.target.value })}
            placeholder="Questify is currently undergoing routine maintenance. Please check back shortly."
            className="w-full text-xs font-medium px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none leading-relaxed"
          ></textarea>
        </div>
      </div>
    </div>
  );
}
