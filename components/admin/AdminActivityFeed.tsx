'use client';

import { Sparkles, Clock, Activity, FileText, User as UserIcon } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { AdminActivityEvent } from './types';

function formatTimeAgo(dateInput?: Date | string): string {
  if (!dateInput) return 'Recently';
  const date = new Date(dateInput);
  const now = new Date();
  const diffSecs = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSecs < 60) return 'Just now';
  const diffMins = Math.floor(diffSecs / 60);
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

interface AdminActivityFeedProps {
  activityEvents: AdminActivityEvent[];
}

export function AdminActivityFeed({ activityEvents }: AdminActivityFeedProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <h2 className="text-base font-bold text-[#1E1B4B]">{t('admin.platformActivityFeed')}</h2>
        </div>
        <span className="text-[11px] font-bold text-gray-400 flex items-center gap-1">
          <Clock className="w-3 h-3" /> {t('admin.liveFeed')}
        </span>
      </div>

      {activityEvents.length === 0 ? (
        <p className="text-xs text-gray-400 py-4 text-center">{t('admin.noActivityRecorded')}</p>
      ) : (
        <div className="divide-y divide-gray-100">
          {activityEvents.map((evt) => (
            <div key={evt.id} className="py-3 flex items-start justify-between gap-3 first:pt-0 last:pb-0">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 w-7 h-7 rounded-lg bg-gray-50 flex items-center justify-center shrink-0 border border-gray-200">
                  {evt.type === 'submission' ? (
                    <Activity className="w-3.5 h-3.5 text-rose-500" />
                  ) : evt.type === 'test' ? (
                    <FileText className="w-3.5 h-3.5 text-indigo-500" />
                  ) : (
                    <UserIcon className="w-3.5 h-3.5 text-emerald-500" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold text-[#1E1B4B]">{evt.title}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">{evt.subtitle}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${evt.badgeColor}`}>
                  {evt.badgeText}
                </span>
                <span className="text-[10px] text-gray-400 font-mono">
                  {formatTimeAgo(evt.timestamp)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
