'use client';

import React from 'react';
import {
  Wrench,
  Megaphone,
  Users,
  Sliders,
  Building,
  Clock
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export type SettingsTabKey = 'maintenance' | 'announcement' | 'access' | 'defaults' | 'branding';

interface SettingsNavTabsProps {
  activeTab: SettingsTabKey;
  onSelectTab: (tab: SettingsTabKey) => void;
  updatedAt?: string | Date;
  updatedBy?: string;
}

export function SettingsNavTabs({
  activeTab,
  onSelectTab,
  updatedAt,
  updatedBy
}: SettingsNavTabsProps) {
  const { t } = useLanguage();

  const items: {
    key: SettingsTabKey;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
    iconColor: string;
  }[] = [
    {
      key: 'maintenance',
      label: t('admin.settingsPage.nav.maintenance'),
      desc: t('admin.settingsPage.nav.maintenanceDesc'),
      icon: Wrench,
      iconColor: 'text-amber-500'
    },
    {
      key: 'announcement',
      label: t('admin.settingsPage.nav.announcement'),
      desc: t('admin.settingsPage.nav.announcementDesc'),
      icon: Megaphone,
      iconColor: 'text-indigo-500'
    },
    {
      key: 'access',
      label: t('admin.settingsPage.nav.access'),
      desc: t('admin.settingsPage.nav.accessDesc'),
      icon: Users,
      iconColor: 'text-emerald-500'
    },
    {
      key: 'defaults',
      label: t('admin.settingsPage.nav.defaults'),
      desc: t('admin.settingsPage.nav.defaultsDesc'),
      icon: Sliders,
      iconColor: 'text-purple-500'
    },
    {
      key: 'branding',
      label: t('admin.settingsPage.nav.branding'),
      desc: t('admin.settingsPage.nav.brandingDesc'),
      icon: Building,
      iconColor: 'text-blue-500'
    }
  ];

  return (
    <aside className="w-full lg:w-64 shrink-0" id="settings-nav-tabs">
      {/* Mobile: Horizontal scrollable chip bar */}
      <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              id={`tab-chip-${item.key}`}
              onClick={() => onSelectTab(item.key)}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 border transition-all duration-200 ease-out motion-reduce:transition-none cursor-pointer ${
                isActive
                  ? 'bg-[#1E1B4B] text-white border-[#1E1B4B] shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : item.iconColor}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Desktop: Vertical left navigation list */}
      <div className="hidden lg:flex lg:flex-col bg-white rounded-2xl border border-slate-200 p-2.5 shadow-xs space-y-1">
        <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {t('admin.settingsPage.nav.sectionLabel')}
        </div>
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              id={`tab-btn-${item.key}`}
              onClick={() => onSelectTab(item.key)}
              className={`w-full px-3 py-2.5 rounded-xl text-left flex items-start gap-3 transition-all duration-200 ease-out motion-reduce:transition-none cursor-pointer ${
                isActive
                  ? 'bg-indigo-50/90 text-[#1E1B4B] border border-indigo-200/80 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent'
              }`}
            >
              <div
                className={`mt-0.5 p-1.5 rounded-lg shrink-0 transition-colors duration-200 motion-reduce:transition-none ${
                  isActive ? 'bg-white shadow-2xs' : 'bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 ${item.iconColor}`} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold truncate">{item.label}</div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">{item.desc}</div>
              </div>
            </button>
          );
        })}

        {updatedAt && (
          <div className="pt-3 mt-2 border-t border-slate-100 px-3 pb-1.5">
            <div className="flex items-start gap-1.5 text-[11px] text-slate-400 font-mono leading-relaxed">
              <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span suppressHydrationWarning>
                {t('admin.settingsPage.lastUpdatedBy', {
                  date: new Date(updatedAt).toLocaleString(),
                  user: updatedBy || t('admin.settingsPage.defaultAdminUser')
                })}
              </span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
