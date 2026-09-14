'use client';

import { 
  Wrench, 
  Megaphone, 
  Users, 
  Sliders, 
  Building 
} from 'lucide-react';

export type SettingsTabKey = 'maintenance' | 'announcement' | 'access' | 'defaults' | 'branding';

interface SettingsNavTabsProps {
  activeTab: SettingsTabKey;
  setActiveTab: (tab: SettingsTabKey) => void;
}

export function SettingsNavTabs({ activeTab, setActiveTab }: SettingsNavTabsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200" id="settings-nav-tabs">
      <button
        type="button"
        id="tab-btn-maintenance"
        onClick={() => setActiveTab('maintenance')}
        className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
          activeTab === 'maintenance'
            ? 'bg-white text-[#1E1B4B] shadow-xs border border-gray-200'
            : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
        }`}
      >
        <Wrench className="w-4 h-4 text-amber-500" />
        <span>Maintenance</span>
      </button>

      <button
        type="button"
        id="tab-btn-announcement"
        onClick={() => setActiveTab('announcement')}
        className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
          activeTab === 'announcement'
            ? 'bg-white text-[#1E1B4B] shadow-xs border border-gray-200'
            : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
        }`}
      >
        <Megaphone className="w-4 h-4 text-indigo-500" />
        <span>Announcement</span>
      </button>

      <button
        type="button"
        id="tab-btn-access"
        onClick={() => setActiveTab('access')}
        className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
          activeTab === 'access'
            ? 'bg-white text-[#1E1B4B] shadow-xs border border-gray-200'
            : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
        }`}
      >
        <Users className="w-4 h-4 text-emerald-500" />
        <span>Registration</span>
      </button>

      <button
        type="button"
        id="tab-btn-defaults"
        onClick={() => setActiveTab('defaults')}
        className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
          activeTab === 'defaults'
            ? 'bg-white text-[#1E1B4B] shadow-xs border border-gray-200'
            : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
        }`}
      >
        <Sliders className="w-4 h-4 text-purple-500" />
        <span>Assessment Defaults</span>
      </button>

      <button
        type="button"
        id="tab-btn-branding"
        onClick={() => setActiveTab('branding')}
        className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
          activeTab === 'branding'
            ? 'bg-white text-[#1E1B4B] shadow-xs border border-gray-200'
            : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
        }`}
      >
        <Building className="w-4 h-4 text-blue-500" />
        <span>Branding & Info</span>
      </button>
    </div>
  );
}
