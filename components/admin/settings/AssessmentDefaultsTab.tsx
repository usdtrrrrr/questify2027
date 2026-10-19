'use client';

import React from 'react';
import { Sliders } from 'lucide-react';
import { SiteSettings } from '@/lib/types/settings';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface AssessmentDefaultsTabProps {
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
}

const SLIDER_MIN = 10;
const SLIDER_MAX = 100;

export function AssessmentDefaultsTab({ settings, setSettings }: AssessmentDefaultsTabProps) {
  const { t } = useLanguage();

  const ticks: { value: number; label: string; alignClass: string }[] = [
    { value: 10, label: t('admin.settingsPage.defaults.tick10'), alignClass: 'left-0 translate-x-0' },
    { value: 50, label: t('admin.settingsPage.defaults.tick50'), alignClass: 'left-[44.4444%] -translate-x-1/2' },
    { value: 70, label: t('admin.settingsPage.defaults.tick70'), alignClass: 'left-[66.6667%] -translate-x-1/2' },
    { value: 100, label: t('admin.settingsPage.defaults.tick100'), alignClass: 'right-0 translate-x-0' }
  ];

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6" id="settings-tab-defaults">
      <div className="pb-6 border-b border-gray-100">
        <h2 className="text-lg font-bold text-[#1E1B4B] flex items-center gap-2">
          <Sliders className="w-5 h-5 text-purple-500" />
          {t('admin.settingsPage.defaults.title')}
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          {t('admin.settingsPage.defaults.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label
            className="block text-xs font-bold text-gray-700 mb-1"
            title={t('admin.settingsPage.defaults.passingThresholdTooltip')}
          >
            {t('admin.settingsPage.defaults.passingThresholdLabel')}{' '}
            <span className="text-indigo-600 font-extrabold font-mono tabular-nums">
              {settings.defaultPassingThreshold}%
            </span>
          </label>
          <input
            type="range"
            id="default-passing-threshold-slider"
            min={SLIDER_MIN}
            max={SLIDER_MAX}
            step="5"
            title={t('admin.settingsPage.defaults.passingThresholdTooltip')}
            value={settings.defaultPassingThreshold}
            onChange={(e) => setSettings({ ...settings, defaultPassingThreshold: Number(e.target.value) })}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
          {/* Proportional tick marks matching true [10..100] scale positions */}
          <div className="relative h-6 mt-1.5 text-[10px] font-mono tabular-nums select-none">
            {ticks.map((tick) => {
              const isSelected = settings.defaultPassingThreshold === tick.value;
              return (
                <button
                  key={tick.value}
                  type="button"
                  onClick={() => setSettings({ ...settings, defaultPassingThreshold: tick.value })}
                  className={`absolute top-0 flex flex-col items-center cursor-pointer transition-colors duration-200 motion-reduce:transition-none ${tick.alignClass} ${
                    isSelected ? 'text-indigo-600 font-bold' : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  <span
                    className={`w-0.5 h-1.5 mb-0.5 rounded-full ${
                      isSelected ? 'bg-indigo-600' : 'bg-gray-300'
                    }`}
                  />
                  <span className="whitespace-nowrap">{tick.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            className="block text-xs font-bold text-gray-700 mb-1"
            title={t('admin.settingsPage.defaults.durationTooltip')}
          >
            {t('admin.settingsPage.defaults.durationLabel')}
          </label>
          <input
            type="number"
            id="default-duration-minutes-input"
            min="5"
            max="240"
            title={t('admin.settingsPage.defaults.durationTooltip')}
            placeholder={t('admin.settingsPage.defaults.durationPlaceholder')}
            value={settings.defaultDurationMinutes}
            onChange={(e) => setSettings({ ...settings, defaultDurationMinutes: Number(e.target.value) })}
            className="w-full text-xs font-semibold font-mono tabular-nums px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
          />
        </div>
      </div>
    </div>
  );
}
