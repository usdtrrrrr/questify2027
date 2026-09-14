'use client';

import { Megaphone } from 'lucide-react';
import { SiteSettings } from '@/lib/types/settings';

interface AnnouncementSettingsTabProps {
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
}

export function AnnouncementSettingsTab({ settings, setSettings }: AnnouncementSettingsTabProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6" id="settings-tab-announcement">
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
  );
}
