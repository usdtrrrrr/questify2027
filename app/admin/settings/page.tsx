'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { SiteSettings, DEFAULT_SITE_SETTINGS } from '@/lib/types/settings';
import { adminClientCache } from '@/lib/cache/adminClientCache';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useSiteConfig } from '@/hooks/useSiteConfig';
import {
  SettingsNavTabs,
  SettingsTabKey,
  SettingsFloatingSaveBar,
  UnsavedSettingsModal,
  MaintenanceSettingsTab,
  AnnouncementSettingsTab,
  AccessSettingsTab,
  AssessmentDefaultsTab,
  BrandingSettingsTab
} from '@/components/admin/settings';

const SETTINGS_CACHE_KEY = 'admin:settings';

function normalizeSettingsForComparison(s: SiteSettings) {
  return {
    siteName: s.siteName || '',
    siteTagline: s.siteTagline || '',
    supportEmail: s.supportEmail || '',
    footerText: s.footerText || '',
    maintenanceMode: Boolean(s.maintenanceMode),
    maintenanceTitle: s.maintenanceTitle || '',
    maintenanceMessage: s.maintenanceMessage || '',
    maintenanceAllowedRoles: [...(s.maintenanceAllowedRoles || [])].sort(),
    maintenanceEstimatedEndTime: s.maintenanceEstimatedEndTime || '',
    allowRegistration: Boolean(s.allowRegistration),
    defaultUserRole: s.defaultUserRole || 'user',
    allowedEmailDomains: s.allowedEmailDomains || '',
    allowGuestPractice: Boolean(s.allowGuestPractice),
    announcement: {
      enabled: Boolean(s.announcement?.enabled),
      title: s.announcement?.title || '',
      message: s.announcement?.message || '',
      type: s.announcement?.type || 'info',
      dismissible: Boolean(s.announcement?.dismissible),
      linkUrl: s.announcement?.linkUrl || '',
      linkLabel: s.announcement?.linkLabel || ''
    },
    defaultPassingThreshold: Number(s.defaultPassingThreshold ?? 70),
    defaultDurationMinutes: Number(s.defaultDurationMinutes ?? 30),
    attemptsRetentionDays: Number(s.attemptsRetentionDays ?? 90)
  };
}

function areSiteSettingsEqual(a: SiteSettings, b: SiteSettings): boolean {
  return JSON.stringify(normalizeSettingsForComparison(a)) === JSON.stringify(normalizeSettingsForComparison(b));
}

export default function AdminSettingsPage() {
  const { t } = useLanguage();
  const { refetch: refetchSiteConfig } = useSiteConfig();
  const cachedInitial = adminClientCache.getData<SiteSettings>(SETTINGS_CACHE_KEY);

  const [settings, setSettings] = useState<SiteSettings>(() => cachedInitial || DEFAULT_SITE_SETTINGS);
  const [savedSettings, setSavedSettings] = useState<SiteSettings>(() => cachedInitial || DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(() => !cachedInitial && !adminClientCache.has(SETTINGS_CACHE_KEY));
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<SettingsTabKey>('maintenance');
  const [pendingTab, setPendingTab] = useState<SettingsTabKey | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const isDirty = useMemo(
    () => !areSiteSettingsEqual(settings, savedSettings),
    [settings, savedSettings]
  );

  useEffect(() => {
    let ignore = false;

    fetch('/api/admin/settings')
      .then((res) => {
        if (!res.ok) throw new Error(t('admin.settingsPage.loadError'));
        return res.json();
      })
      .then((data) => {
        if (!ignore && data) {
          adminClientCache.set(SETTINGS_CACHE_KEY, data);
          setSettings(data);
          setSavedSettings(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setFeedback({ type: 'error', message: err.message || t('admin.settingsPage.loadError') });
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [t]);

  const handleSelectTab = (nextTab: SettingsTabKey) => {
    if (nextTab === activeTab) return;
    if (isDirty) {
      setPendingTab(nextTab);
      return;
    }
    setActiveTab(nextTab);
  };

  const handleUndo = () => {
    setSettings(savedSettings);
    setFeedback(null);
  };

  const handleDiscardAndSwitch = () => {
    if (pendingTab) {
      setSettings(savedSettings);
      setActiveTab(pendingTab);
    }
    setPendingTab(null);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || t('admin.settingsPage.saveError'));
      }

      adminClientCache.set(SETTINGS_CACHE_KEY, data.settings);
      setSettings(data.settings);
      setSavedSettings(data.settings);
      refetchSiteConfig().catch(() => {});
      setFeedback({ type: 'success', message: t('admin.settingsPage.saveSuccess') });
      setTimeout(() => setFeedback(null), 5000);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || t('admin.settingsPage.networkError') });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20" id="settings-loading">
        <div className="w-8 h-8 border-4 border-[#4F46E5] border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-bold text-gray-500">{t('admin.settingsPage.loading')}</p>
      </div>
    );
  }

  return (
    <div className="pb-24 space-y-4" id="admin-settings-page">
      {/* Feedback Toast */}
      {feedback && (
        <div
          id="settings-feedback-alert"
          className={`p-4 rounded-xl text-xs font-bold flex items-center justify-between shadow-xs transition-all duration-200 motion-reduce:transition-none ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-bold underline opacity-70 hover:opacity-100 cursor-pointer"
          >
            {t('admin.settingsPage.dismiss')}
          </button>
        </div>
      )}

      {/* Main Frame: Left vertical nav on desktop (horizontal chip bar on mobile) + Active section panel */}
      <div className="flex flex-col lg:flex-row items-start gap-6">
        <SettingsNavTabs
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          updatedAt={settings.updatedAt}
          updatedBy={settings.updatedBy}
        />

        <div className="flex-1 w-full min-w-0">
          {activeTab === 'maintenance' && (
            <MaintenanceSettingsTab settings={settings} setSettings={setSettings} />
          )}

          {activeTab === 'announcement' && (
            <AnnouncementSettingsTab settings={settings} setSettings={setSettings} />
          )}

          {activeTab === 'access' && (
            <AccessSettingsTab settings={settings} setSettings={setSettings} />
          )}

          {activeTab === 'defaults' && (
            <AssessmentDefaultsTab settings={settings} setSettings={setSettings} />
          )}

          {activeTab === 'branding' && (
            <BrandingSettingsTab settings={settings} setSettings={setSettings} />
          )}
        </div>
      </div>

      {/* Floating Bottom Save Bar when dirty */}
      <SettingsFloatingSaveBar
        isDirty={isDirty}
        saving={saving}
        onUndo={handleUndo}
        onSave={() => handleSave()}
      />

      {/* Unsaved Changes Confirmation Modal when switching sections */}
      <UnsavedSettingsModal
        isOpen={pendingTab !== null}
        onStay={() => setPendingTab(null)}
        onDiscardAndSwitch={handleDiscardAndSwitch}
      />
    </div>
  );
}
