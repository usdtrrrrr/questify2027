/**
 * AdminActivityFeed Component
 *
 * Displays chronological audit events and administrative actions
 * across assessments, user management, and quiz submissions.
 *
 * Props:
 * - activityEvents: Array of recent platform activity items.
 *
 * Render Logic:
 * - High-Contrast Monolith card (bg-neutral-900 with subtle row hover effects).
 * - Zero borders across the container and items.
 * - Monospace typography (font-mono) for chronological timestamps and status badges.
 * - Strategic gold glow accents for the feed indicator.
 */

'use client';

import React from 'react';
import { Sparkles, Clock, Activity, FileText, User as UserIcon } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { formatTimeAgo } from '@/lib/utils/date';
import { AdminActivityEvent } from './types';

export interface AdminActivityFeedProps {
  activityEvents: AdminActivityEvent[];
}

export function AdminActivityFeed({ activityEvents }: AdminActivityFeedProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs animate-[fade-in-up_0.4s_ease-out_forwards] delay-250">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-accent/10 flex items-center justify-center text-accent">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <h2 className="text-base font-bold text-ink tracking-tight">
            {t('admin.platformActivityFeed') || 'Activity Audit Log'}
          </h2>
        </div>
        <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
          <Clock className="w-3 h-3 text-slate-400" /> {t('admin.liveFeed') || 'Live Stream'}
        </span>
      </div>

      {activityEvents.length === 0 ? (
        <p className="text-xs text-slate-500 py-6 text-center font-sans">
          {t('admin.noActivityRecorded') || 'No recent activity recorded.'}
        </p>
      ) : (
        <div className="space-y-1.5">
          {activityEvents.map((evt) => (
            <div
              key={evt.id}
              className="py-2 px-2.5 rounded-xl hover:bg-slate-50 transition-colors duration-200 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 text-slate-600">
                  {evt.type === 'submission' ? (
                    <Activity className="w-3.5 h-3.5 text-rose-500" />
                  ) : evt.type === 'test' ? (
                    <FileText className="w-3.5 h-3.5 text-accent" />
                  ) : (
                    <UserIcon className="w-3.5 h-3.5 text-primary" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink truncate">{evt.title}</p>
                  <p className="text-[11px] text-slate-500 truncate font-sans">{evt.subtitle}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-0.5 shrink-0">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                  {evt.badgeText}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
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
