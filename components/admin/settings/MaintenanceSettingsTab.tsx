'use client';

import React, { useState } from 'react';
import { Sparkles, Wrench } from 'lucide-react';
import { SiteSettings } from '@/lib/types/settings';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { ConfirmMaintenanceModal } from './ConfirmMaintenanceModal';

interface MaintenanceSettingsTabProps {
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
}

type PendingMaintenanceAction = 'toggle' | 'upgrade' | 'break' | 'emergency' | null;

export function MaintenanceSettingsTab({ settings, setSettings }: MaintenanceSettingsTabProps) {
  const { t } = useLanguage();
  const [pendingAction, setPendingAction] = useState<PendingMaintenanceAction>(null);

  const applyMaintenanceAction = (action: Exclude<PendingMaintenanceAction, null>) => {
    if (action === 'toggle') {
      setSettings((prev) => ({ ...prev, maintenanceMode: true }));
    } else if (action === 'upgrade') {
      setSettings((prev) => ({
        ...prev,
        maintenanceMode: true,
        maintenanceTitle: t('admin.settingsPage.maintenance.presetUpgradeTitle'),
        maintenanceMessage: t('admin.settingsPage.maintenance.presetUpgradeMsg')
      }));
    } else if (action === 'break') {
      setSettings((prev) => ({
        ...prev,
        maintenanceMode: true,
        maintenanceTitle: t('admin.settingsPage.maintenance.presetBreakTitle'),
        maintenanceMessage: t('admin.settingsPage.maintenance.presetBreakMsg')
      }));
    } else if (action === 'emergency') {
      setSettings((prev) => ({
        ...prev,
        maintenanceMode: true,
        maintenanceTitle: t('admin.settingsPage.maintenance.presetEmergencyTitle'),
        maintenanceMessage: t('admin.settingsPage.maintenance.presetEmergencyMsg')
      }));
    }
  };

  const handleToggleChange = (checked: boolean) => {
    if (checked && !settings.maintenanceMode) {
      setPendingAction('toggle');
      return;
    }
    setSettings((prev) => ({ ...prev, maintenanceMode: checked }));
  };

  const handlePresetClick = (preset: 'upgrade' | 'break' | 'emergency') => {
    if (!settings.maintenanceMode) {
      setPendingAction(preset);
      return;
    }
    applyMaintenanceAction(preset);
  };

  const handleConfirmEnable = () => {
    if (pendingAction) {
      applyMaintenanceAction(pendingAction);
    }
    setPendingAction(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6" id="settings-tab-maintenance">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
        <div>
          <h2 className="text-lg font-bold text-[#1E1B4B] flex items-center gap-2">
            <Wrench className="w-5 h-5 text-amber-500" />
            {t('admin.settingsPage.maintenance.title')}
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {t('admin.settingsPage.maintenance.subtitle')}
          </p>
        </div>

        {/* Toggle Switch */}
        <label
          className="relative inline-flex items-center cursor-pointer select-none"
          title={t('admin.settingsPage.maintenance.toggleTooltip')}
        >
          <input
            type="checkbox"
            id="maintenance-mode-toggle"
            checked={settings.maintenanceMode}
            onChange={(e) => handleToggleChange(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 transition-colors duration-200 ease-out motion-reduce:transition-none after:transition-transform after:duration-200 after:ease-out motion-reduce:after:transition-none peer-checked:bg-rose-600"></div>
          <span className="ml-3 text-xs font-bold text-gray-900">
            {settings.maintenanceMode
              ? t('admin.settingsPage.maintenance.statusEnabled')
              : t('admin.settingsPage.maintenance.statusDisabled')}
          </span>
        </label>
      </div>

      {/* Quick Presets */}
      <div className="p-4 bg-amber-50/60 rounded-xl border border-amber-200/80">
        <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5 mb-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-700" />
          {t('admin.settingsPage.maintenance.presetsLabel')}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handlePresetClick('upgrade')}
            className="px-3 py-1.5 bg-white hover:bg-amber-100/80 border border-amber-300 rounded-lg text-xs font-semibold text-amber-900 transition-colors duration-200 motion-reduce:transition-none cursor-pointer"
          >
            {t('admin.settingsPage.maintenance.presetUpgradeBtn')}
          </button>
          <button
            type="button"
            onClick={() => handlePresetClick('break')}
            className="px-3 py-1.5 bg-white hover:bg-amber-100/80 border border-amber-300 rounded-lg text-xs font-semibold text-amber-900 transition-colors duration-200 motion-reduce:transition-none cursor-pointer"
          >
            {t('admin.settingsPage.maintenance.presetBreakBtn')}
          </button>
          <button
            type="button"
            onClick={() => handlePresetClick('emergency')}
            className="px-3 py-1.5 bg-white hover:bg-rose-100/80 border border-rose-300 rounded-lg text-xs font-semibold text-rose-900 transition-colors duration-200 motion-reduce:transition-none cursor-pointer"
          >
            {t('admin.settingsPage.maintenance.presetEmergencyBtn')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              {t('admin.settingsPage.maintenance.headingLabel')}
            </label>
            <input
              type="text"
              value={settings.maintenanceTitle}
              onChange={(e) => setSettings({ ...settings, maintenanceTitle: e.target.value })}
              placeholder={t('admin.settingsPage.maintenance.headingPlaceholder')}
              className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
            />
          </div>

          <div>
            <label
              className="block text-xs font-bold text-gray-700 mb-1"
              title={t('admin.settingsPage.maintenance.returnTimeTooltip')}
            >
              {t('admin.settingsPage.maintenance.returnTimeLabel')}
            </label>
            <input
              type="datetime-local"
              title={t('admin.settingsPage.maintenance.returnTimeTooltip')}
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
                {t('admin.settingsPage.maintenance.clearTimeBtn')}
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              {t('admin.settingsPage.maintenance.bypassLabel')}
            </label>
            <div className="space-y-2 bg-gray-50 p-3 rounded-xl border border-gray-200">
              <label className="flex items-center gap-2 text-xs font-semibold text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.maintenanceAllowedRoles.includes('admin')}
                  disabled
                  className="rounded border-gray-300 text-indigo-600"
                />
                <span>{t('admin.settingsPage.maintenance.bypassAdminLabel')}</span>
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
                <span>{t('admin.settingsPage.maintenance.bypassEducatorLabel')}</span>
              </label>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">
            {t('admin.settingsPage.maintenance.messageLabel')}
          </label>
          <textarea
            rows={7}
            value={settings.maintenanceMessage}
            onChange={(e) => setSettings({ ...settings, maintenanceMessage: e.target.value })}
            placeholder={t('admin.settingsPage.maintenance.messagePlaceholder')}
            className="w-full text-xs font-medium px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none leading-relaxed"
          ></textarea>
        </div>
      </div>

      <ConfirmMaintenanceModal
        isOpen={pendingAction !== null}
        onCancel={() => setPendingAction(null)}
        onConfirm={handleConfirmEnable}
      />
    </div>
  );
}
