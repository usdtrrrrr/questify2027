'use client';

import { Sliders } from 'lucide-react';
import { SiteSettings } from '@/lib/types/settings';

interface AssessmentDefaultsTabProps {
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
}

export function AssessmentDefaultsTab({ settings, setSettings }: AssessmentDefaultsTabProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6" id="settings-tab-defaults">
      <div className="pb-6 border-b border-gray-100">
        <h2 className="text-lg font-bold text-[#1E1B4B] flex items-center gap-2">
          <Sliders className="w-5 h-5 text-purple-500" />
          Assessment Engine Global Defaults
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Set default thresholds applied when instructors create new exams or assessments.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">
            Default Passing Grade Threshold (%): <span className="text-indigo-600 font-extrabold">{settings.defaultPassingThreshold}%</span>
          </label>
          <input
            type="range"
            min="10"
            max="100"
            step="5"
            value={settings.defaultPassingThreshold}
            onChange={(e) => setSettings({ ...settings, defaultPassingThreshold: Number(e.target.value) })}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
          <div className="flex justify-between text-[10px] text-gray-400 font-mono mt-1">
            <span>10%</span>
            <span>50%</span>
            <span>70% (Standard)</span>
            <span>100%</span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">
            Default Exam Duration (Minutes)
          </label>
          <input
            type="number"
            min="5"
            max="240"
            value={settings.defaultDurationMinutes}
            onChange={(e) => setSettings({ ...settings, defaultDurationMinutes: Number(e.target.value) })}
            className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
          />
        </div>
      </div>
    </div>
  );
}
