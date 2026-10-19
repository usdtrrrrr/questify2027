'use client';

import React from 'react';
import { Megaphone, Info, AlertTriangle, AlertCircle, CheckCircle2 } from 'lucide-react';
import { SiteSettings } from '@/lib/types/settings';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface AnnouncementSettingsTabProps {
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
}

export function AnnouncementSettingsTab({ settings, setSettings }: AnnouncementSettingsTabProps) {
  const { t } = useLanguage();

  const bannerTypes: {
    key: SiteSettings['announcement']['type'];
    label: string;
    dotClass: string;
  }[] = [
    {
      key: 'info',
      label: t('admin.settingsPage.announcement.typeInfo'),
      dotClass: 'bg-indigo-600'
    },
    {
      key: 'warning',
      label: t('admin.settingsPage.announcement.typeWarning'),
      dotClass: 'bg-amber-500'
    },
    {
      key: 'alert',
      label: t('admin.settingsPage.announcement.typeAlert'),
      dotClass: 'bg-rose-500'
    },
    {
      key: 'success',
      label: t('admin.settingsPage.announcement.typeSuccess'),
      dotClass: 'bg-emerald-600'
    }
  ];

  const previewTheme = {
    info: {
      container: 'bg-indigo-600 text-white border-indigo-700',
      badge: 'bg-black/20 text-white',
      action: 'bg-white/20 hover:bg-white/30 text-white',
      Icon: Info
    },
    warning: {
      container: 'bg-amber-500 text-slate-950 border-amber-600',
      badge: 'bg-black/15 text-slate-950',
      action: 'bg-slate-950/15 hover:bg-slate-950/25 text-slate-950',
      Icon: AlertTriangle
    },
    alert: {
      // Soft/light background for Urgent/Alert instead of solid red
      container: 'bg-rose-50 text-rose-900 border-rose-200',
      badge: 'bg-rose-100 text-rose-800 border border-rose-200',
      action: 'bg-rose-700 hover:bg-rose-800 text-white',
      Icon: AlertCircle
    },
    success: {
      container: 'bg-emerald-600 text-white border-emerald-700',
      badge: 'bg-black/20 text-white',
      action: 'bg-white/20 hover:bg-white/30 text-white',
      Icon: CheckCircle2
    }
  }[settings.announcement.type || 'info'];

  const PreviewIcon = previewTheme.Icon;
  const typedTitle = settings.announcement.title;
  const typedMessage = settings.announcement.message;
  const typedLinkUrl = settings.announcement.linkUrl || '';
  const typedLinkLabel = settings.announcement.linkLabel || '';
  const hasAnyPreviewContent = Boolean(typedTitle || typedMessage || typedLinkUrl || typedLinkLabel);

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6" id="settings-tab-announcement">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
        <div>
          <h2 className="text-lg font-bold text-[#1E1B4B] flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-indigo-500" />
            {t('admin.settingsPage.announcement.title')}
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {t('admin.settingsPage.announcement.subtitle')}
          </p>
        </div>

        <label
          className="relative inline-flex items-center cursor-pointer select-none"
          title={t('admin.settingsPage.announcement.toggleTooltip')}
        >
          <input
            type="checkbox"
            id="announcement-enabled-toggle"
            checked={settings.announcement.enabled}
            onChange={(e) =>
              setSettings({
                ...settings,
                announcement: { ...settings.announcement, enabled: e.target.checked }
              })
            }
            className="sr-only peer"
          />
          <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 transition-colors duration-200 ease-out motion-reduce:transition-none after:transition-transform after:duration-200 after:ease-out motion-reduce:after:transition-none peer-checked:bg-[#4F46E5]"></div>
          <span className="ml-3 text-xs font-bold text-gray-900">
            {settings.announcement.enabled
              ? t('admin.settingsPage.announcement.statusActive')
              : t('admin.settingsPage.announcement.statusInactive')}
          </span>
        </label>
      </div>

      {/* Live Preview using exact typed values */}
      <div>
        <div className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">
          {t('admin.settingsPage.announcement.livePreviewLabel')}
        </div>
        <div
          id="announcement-live-preview"
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 shadow-xs transition-colors duration-200 motion-reduce:transition-none ${previewTheme.container}`}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <PreviewIcon className="w-4 h-4 shrink-0" />
            {hasAnyPreviewContent ? (
              <>
                {typedTitle && (
                  <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold shrink-0 ${previewTheme.badge}`}>
                    {typedTitle}
                  </span>
                )}
                <span className="break-words">{typedMessage}</span>
              </>
            ) : (
              <span className="italic opacity-75">
                {t('admin.settingsPage.announcement.emptyPreviewHint')}
              </span>
            )}
          </div>
          {(typedLinkUrl || typedLinkLabel) && (
            <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 transition-colors ${previewTheme.action}`}>
              {typedLinkLabel || typedLinkUrl} &rarr;
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              {t('admin.settingsPage.announcement.typeLabel')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {bannerTypes.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      announcement: { ...settings.announcement, type: item.key }
                    })
                  }
                  className={`px-3 py-2 rounded-xl text-xs font-bold border text-left flex items-center justify-between transition-all duration-200 motion-reduce:transition-none cursor-pointer ${
                    settings.announcement.type === item.key
                      ? 'border-[#4F46E5] bg-indigo-50 text-[#4F46E5] ring-2 ring-[#4F46E5]/20'
                      : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className={`w-3 h-3 rounded-full ${item.dotClass}`}></span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              {t('admin.settingsPage.announcement.badgeTitleLabel')}
            </label>
            <input
              type="text"
              value={settings.announcement.title}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  announcement: { ...settings.announcement, title: e.target.value }
                })
              }
              placeholder={t('admin.settingsPage.announcement.badgeTitlePlaceholder')}
              className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {t('admin.settingsPage.announcement.actionUrlLabel')}
              </label>
              <input
                type="text"
                value={settings.announcement.linkUrl || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    announcement: { ...settings.announcement, linkUrl: e.target.value }
                  })
                }
                placeholder={t('admin.settingsPage.announcement.actionUrlPlaceholder')}
                className="w-full text-xs font-semibold px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                {t('admin.settingsPage.announcement.buttonLabel')}
              </label>
              <input
                type="text"
                value={settings.announcement.linkLabel || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    announcement: { ...settings.announcement, linkLabel: e.target.value }
                  })
                }
                placeholder={t('admin.settingsPage.announcement.buttonLabelPlaceholder')}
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
            <span>{t('admin.settingsPage.announcement.dismissibleLabel')}</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">
            {t('admin.settingsPage.announcement.messageLabel')}
          </label>
          <textarea
            rows={6}
            value={settings.announcement.message}
            onChange={(e) =>
              setSettings({
                ...settings,
                announcement: { ...settings.announcement, message: e.target.value }
              })
            }
            placeholder={t('admin.settingsPage.announcement.messagePlaceholder')}
            className="w-full text-xs font-medium px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] outline-none leading-relaxed"
          ></textarea>
        </div>
      </div>
    </div>
  );
}
