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

export interface AdminActivityFeedProps {
  activityEvents: AdminActivityEvent[];
}

export function AdminActivityFeed({ activityEvents }: AdminActivityFeedProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-neutral-900 p-5 rounded-2xl animate-[fade-in-up_0.4s_ease-out_forwards] delay-250">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-neutral-800 flex items-center justify-center text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.5)]">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <h2 className="text-base font-bold text-white tracking-tight">
            {t('admin.platformActivityFeed') || 'Activity Audit Log'}
          </h2>
        </div>
        <span className="text-[11px] font-mono text-neutral-400 flex items-center gap-1">
          <Clock className="w-3 h-3 text-neutral-500" /> {t('admin.liveFeed') || 'Live Stream'}
        </span>
      </div>

      {activityEvents.length === 0 ? (
        <p className="text-xs text-neutral-500 py-6 text-center font-sans">
          {t('admin.noActivityRecorded') || 'No recent activity recorded.'}
        </p>
      ) : (
        <div className="space-y-1.5">
          {activityEvents.map((evt) => (
            <div
              key={evt.id}
              className="py-2 px-2.5 rounded-xl hover:bg-neutral-800/60 transition-colors duration-200 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-neutral-800 flex items-center justify-center shrink-0 text-neutral-300">
                  {evt.type === 'submission' ? (
                    <Activity className="w-3.5 h-3.5 text-rose-400" />
                  ) : evt.type === 'test' ? (
                    <FileText className="w-3.5 h-3.5 text-yellow-500" />
                  ) : (
                    <UserIcon className="w-3.5 h-3.5 text-indigo-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-neutral-200 truncate">{evt.title}</p>
                  <p className="text-[11px] text-neutral-400 truncate font-sans">{evt.subtitle}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-0.5 shrink-0">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-neutral-800 text-neutral-300">
                  {evt.badgeText}
                </span>
                <span className="text-[10px] text-neutral-500 font-mono">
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
