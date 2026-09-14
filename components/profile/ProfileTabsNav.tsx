'use client';

import { Sparkles, User, Shield } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export type ProfileTabKey = 'overview' | 'settings' | 'security';

interface ProfileTabsNavProps {
  activeTab: ProfileTabKey;
  setActiveTab: (tab: ProfileTabKey) => void;
}

export function ProfileTabsNav({ activeTab, setActiveTab }: ProfileTabsNavProps) {
  const { locale } = useLanguage();

  return (
    <div className="flex border-b border-border mb-6 overflow-x-auto no-scrollbar gap-2 sm:gap-6" id="profile-tabs-nav">
      <button
        type="button"
        id="profile-tab-overview"
        onClick={() => setActiveTab('overview')}
        className={`pb-3 px-3 text-sm transition-colors whitespace-nowrap flex items-center gap-2 cursor-pointer ${
          activeTab === 'overview'
            ? 'border-b-2 border-primary text-primary font-bold'
            : 'text-muted-foreground hover:text-foreground font-medium'
        }`}
      >
        <Sparkles className="w-4 h-4" />
        <span>{locale === 'vi' ? 'Tổng quan' : 'Overview'}</span>
      </button>

      <button
        type="button"
        id="profile-tab-settings"
        onClick={() => setActiveTab('settings')}
        className={`pb-3 px-3 text-sm transition-colors whitespace-nowrap flex items-center gap-2 cursor-pointer ${
          activeTab === 'settings'
            ? 'border-b-2 border-primary text-primary font-bold'
            : 'text-muted-foreground hover:text-foreground font-medium'
        }`}
      >
        <User className="w-4 h-4" />
        <span>{locale === 'vi' ? 'Cài đặt' : 'Settings'}</span>
      </button>

      <button
        type="button"
        id="profile-tab-security"
        onClick={() => setActiveTab('security')}
        className={`pb-3 px-3 text-sm transition-colors whitespace-nowrap flex items-center gap-2 cursor-pointer ${
          activeTab === 'security'
            ? 'border-b-2 border-primary text-primary font-bold'
            : 'text-muted-foreground hover:text-foreground font-medium'
        }`}
      >
        <Shield className="w-4 h-4" />
        <span>{locale === 'vi' ? 'Bảo mật' : 'Security'}</span>
      </button>
    </div>
  );
}
