'use client';

import { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { SiteSettings, DEFAULT_SITE_SETTINGS } from '@/lib/types/settings';
import { adminClientCache } from '@/lib/cache/adminClientCache';
import {
  SettingsHeader,
  SettingsNavTabs,
  SettingsTabKey,
  MaintenanceSettingsTab,
  AnnouncementSettingsTab,
  AccessSettingsTab,
  AssessmentDefaultsTab,
  BrandingSettingsTab
} from '@/components/admin/settings';

const SETTINGS_CACHE_KEY = 'admin:settings';

export default function AdminSettingsPage() {
  const cachedInitial = adminClientCache.getData<SiteSettings>(SETTINGS_CACHE_KEY);

  const [settings, setSettings] = useState<SiteSettings>(() => cachedInitial || DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(() => !cachedInitial && !adminClientCache.has(SETTINGS_CACHE_KEY));
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<SettingsTabKey>('maintenance');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    let ignore = false;

    fetch('/api/admin/settings')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load settings');
        return res.json();
      })
      .then((data) => {
        if (!ignore && data) {
          adminClientCache.set(SETTINGS_CACHE_KEY, data);
          setSettings(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setFeedback({ type: 'error', message: err.message || 'Error fetching system settings' });
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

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
        throw new Error(data.error || 'Failed to update settings');
      }

      adminClientCache.set(SETTINGS_CACHE_KEY, data.settings);
      setSettings(data.settings);
      setFeedback({ type: 'success', message: 'Site configuration updated successfully!' });
      setTimeout(() => setFeedback(null), 5000);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error saving settings' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20" id="settings-loading">
        <div className="w-8 h-8 border-4 border-[#4F46E5] border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-bold text-gray-500">Loading Site Configuration...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="admin-settings-page">
      {/* Top Header & Save Action Bar */}
      <SettingsHeader 
        settings={settings} 
        saving={saving} 
        onSave={handleSave} 
      />

      {/* Feedback Toast */}
      {feedback && (
        <div
          id="settings-feedback-alert"
          className={`p-4 rounded-xl text-xs font-bold flex items-center justify-between shadow-xs transition-all ${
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
            Dismiss
          </button>
        </div>
      )}

      {/* Settings Navigation Tabs */}
      <SettingsNavTabs 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
      />

      {/* Tab Panels */}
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
  );
}
