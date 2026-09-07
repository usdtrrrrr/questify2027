'use client';

import { useState, useEffect } from 'react';
import {
  Wrench,
  Megaphone,
  Users,
  ShieldCheck,
  Building,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Clock,
  ExternalLink,
  Info,
  Sliders,
  Sparkles,
  Lock,
  Globe
} from 'lucide-react';
import { SiteSettings, DEFAULT_SITE_SETTINGS } from '@/lib/types/settings';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'maintenance' | 'announcement' | 'access' | 'defaults' | 'branding'>('maintenance');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load settings');
        return res.json();
      })
      .then((data) => {
        setSettings(data);
      })
      .catch((err) => {
        setFeedback({ type: 'error', message: err.message || 'Error fetching system settings' });
      })
      .finally(() => {
        setLoading(false);
      });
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

      setSettings(data.settings);
      setFeedback({ type: 'success', message: 'Site configuration updated successfully!' });
      setTimeout(() => setFeedback(null), 5000);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error saving settings' });
    } finally {
      setSaving(false);
    }
  };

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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-[#4F46E5] border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-bold text-gray-500">Loading Site Configuration...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Save Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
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
              <span>
                Last updated {new Date(settings.updatedAt).toLocaleString()} by {settings.updatedBy || 'admin'}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleSave()}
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

      {/* Feedback Toast */}
      {feedback && (
        <div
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
          <button onClick={() => setFeedback(null)} className="text-xs font-bold underline opacity-70 hover:opacity-100 cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Settings Navigation Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
        <button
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

      {/* TAB CONTENT 1: MAINTENANCE */}
      {activeTab === 'maintenance' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6">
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
      )}

      {/* TAB CONTENT 2: ANNOUNCEMENT */}
      {activeTab === 'announcement' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-bold text-[#1E1B4B] flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-indigo-500" />
                Global Platform Announcement
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Broadcast an interactive notification banner across all student, test, and quest screens.
              </p>
            </div>

            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                checked={settings.announcement.enabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    announcement: { ...settings.announcement, enabled: e.target.checked }
                  })
                }
                className="sr-only peer"
              />
              <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-[#4F46E5]"></div>
              <span className="ml-3 text-xs font-bold text-gray-900">
                {settings.announcement.enabled ? 'Banner Active' : 'Banner Inactive'}
              </span>
            </label>
          </div>

          {/* Live Preview */}
          <div>
            <div className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">Live Preview</div>
            <div
              className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 shadow-xs ${
                settings.announcement.type === 'info'
                  ? 'bg-indigo-600 text-white border-indigo-700'
                  : settings.announcement.type === 'warning'
                  ? 'bg-amber-500 text-slate-950 border-amber-600'
                  : settings.announcement.type === 'alert'
                  ? 'bg-rose-600 text-white border-rose-700'
                  : 'bg-emerald-600 text-white border-emerald-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-black/20 text-[10px] uppercase font-bold">
                  {settings.announcement.title || 'Platform Notice'}
                </span>
                <span>{settings.announcement.message || 'Sample announcement message text will appear here.'}</span>
              </div>
              {settings.announcement.linkUrl && (
                <span className="bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded text-[11px] font-bold">
                  {settings.announcement.linkLabel || 'View'} &rarr;
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Banner Type / Theme</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['info', 'warning', 'alert', 'success'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() =>
                        setSettings({
                          ...settings,
                          announcement: { ...settings.announcement, type: t }
                        })
                      }
                      className={`px-3 py-2 rounded-xl text-xs font-bold border text-left flex items-center justify-between capitalize transition-all cursor-pointer ${
                        settings.announcement.type === t
                          ? 'border-[#4F46E5] bg-indigo-50 text-[#4F46E5] ring-2 ring-[#4F46E5]/20'
                          : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      <span>{t}</span>
                      <span
                        className={`w-3 h-3 rounded-full ${
                          t === 'info'
                            ? 'bg-indigo-600'
                            : t === 'warning'
                            ? 'bg-amber-500'
                            : t === 'alert'
                            ? 'bg-rose-600'
                            : 'bg-emerald-600'
                        }`}
                      ></span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Badge Tag / Title</label>
                <input
                  type="text"
                  value={settings.announcement.title}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      announcement: { ...settings.announcement, title: e.target.value }
                    })
                  }
                  placeholder="e.g., Scheduled Exam"
                  className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Action Link URL</label>
                  <input
                    type="text"
                    value={settings.announcement.linkUrl || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        announcement: { ...settings.announcement, linkUrl: e.target.value }
                      })
                    }
                    placeholder="/tests/demo"
                    className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Button Label</label>
                  <input
                    type="text"
                    value={settings.announcement.linkLabel || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        announcement: { ...settings.announcement, linkLabel: e.target.value }
                      })
                    }
                    placeholder="Take Practice Exam"
                    className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-gray-800 cursor-pointer pt-2">
                <input
                  type="checkbox"
                  checked={settings.announcement.dismissible}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      announcement: { ...settings.announcement, dismissible: e.target.checked }
                    })
                  }
                  className="rounded border-gray-300 text-indigo-600 cursor-pointer"
                />
                <span>Allow users to dismiss banner on their device</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Announcement Message</label>
              <textarea
                rows={6}
                value={settings.announcement.message}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    announcement: { ...settings.announcement, message: e.target.value }
                  })
                }
                placeholder="Enter important update for students and educators..."
                className="w-full text-xs font-medium px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none leading-relaxed"
              ></textarea>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 3: ACCESS & REGISTRATION */}
      {activeTab === 'access' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6">
          <div className="pb-6 border-b border-gray-100">
            <h2 className="text-lg font-bold text-[#1E1B4B] flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-500" />
              Registration & Access Policies
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Control how new students and instructors create accounts and access testing content.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-gray-900">Public Self-Registration</div>
                  <div className="text-[11px] text-gray-500">Allow new users to sign up via public registration form</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.allowRegistration}
                  onChange={(e) => setSettings({ ...settings, allowRegistration: e.target.checked })}
                  className="w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
              </div>

              <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-gray-900">Guest Quest Practice</div>
                  <div className="text-[11px] text-gray-500">Allow unauthenticated visitors to try sample training questions</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.allowGuestPractice}
                  onChange={(e) => setSettings({ ...settings, allowGuestPractice: e.target.checked })}
                  className="w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Default Role Assigned on Signup</label>
                <select
                  value={settings.defaultUserRole}
                  onChange={(e) => setSettings({ ...settings, defaultUserRole: e.target.value as any })}
                  className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none cursor-pointer"
                >
                  <option value="user">User / Student</option>
                  <option value="educator">Educator</option>
                </select>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Allowed Email Domains Whitelist (Optional)
                </label>
                <p className="text-[11px] text-gray-500 mb-2">
                  Restrict registration to specific educational institutions or organization domains (comma-separated). Leave empty to allow any valid email.
                </p>
                <textarea
                  rows={4}
                  value={settings.allowedEmailDomains}
                  onChange={(e) => setSettings({ ...settings, allowedEmailDomains: e.target.value })}
                  placeholder="e.g. school.edu, district.k12.or.us, university.ac.uk"
                  className="w-full text-xs font-mono px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
                ></textarea>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 4: ASSESSMENT DEFAULTS */}
      {activeTab === 'defaults' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6">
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
      )}

      {/* TAB CONTENT 5: BRANDING & CONTACT */}
      {activeTab === 'branding' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6">
          <div className="pb-6 border-b border-gray-100">
            <h2 className="text-lg font-bold text-[#1E1B4B] flex items-center gap-2">
              <Building className="w-5 h-5 text-blue-500" />
              Site Branding & Support Metadata
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Customize the platform organization title, support inbox, and system copyright.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Platform Brand Name</label>
                <input
                  type="text"
                  value={settings.siteName}
                  onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                  placeholder="Questify"
                  className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Brand Tagline</label>
                <input
                  type="text"
                  value={settings.siteTagline}
                  onChange={(e) => setSettings({ ...settings, siteTagline: e.target.value })}
                  placeholder="Digital Skills Assessment Platform"
                  className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Support Contact Email</label>
                <input
                  type="email"
                  value={settings.supportEmail}
                  onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                  placeholder="support@questify.edu"
                  className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Footer Copyright Text</label>
                <input
                  type="text"
                  value={settings.footerText}
                  onChange={(e) => setSettings({ ...settings, footerText: e.target.value })}
                  placeholder="© 2026 Questify Inc."
                  className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
