'use client';

import { useState, useEffect } from 'react';
import { Info, AlertTriangle, AlertCircle, CheckCircle, X, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useSiteConfig } from '@/hooks/useSiteConfig';

function isMessageDismissed(message?: string): boolean {
  if (!message || typeof window === 'undefined') return false;
  const storageKey = `dismissed_announcement_${encodeURIComponent(message.substring(0, 32))}`;
  try {
    return localStorage.getItem(storageKey) === 'true';
  } catch {
    return false;
  }
}

export function GlobalAnnouncement() {
  const { announcement } = useSiteConfig();
  const [dismissedMessage, setDismissedMessage] = useState<string | null>(null);
  const [isLocallyDismissed, setIsLocallyDismissed] = useState(false);

  useEffect(() => {
    if (announcement?.message && announcement.dismissible) {
      if (isMessageDismissed(announcement.message)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setIsLocallyDismissed(true);
      }
    }
  }, [announcement?.message, announcement?.dismissible]);

  if (!announcement || !announcement.enabled || !announcement.message) {
    return null;
  }

  if (dismissedMessage === announcement.message || (isLocallyDismissed && announcement.dismissible)) {
    return null;
  }

  const handleDismiss = () => {
    if (announcement.message) {
      const storageKey = `dismissed_announcement_${encodeURIComponent(announcement.message.substring(0, 32))}`;
      try {
        localStorage.setItem(storageKey, 'true');
      } catch {
        // Ignore localStorage quota/access restrictions
      }
      setDismissedMessage(announcement.message);
    }
  };

  const styleConfig = {
    info: {
      bg: 'bg-indigo-600 text-white border-indigo-700',
      icon: Info,
      badge: 'bg-indigo-700/80 text-white',
      btn: 'bg-white text-indigo-700 hover:bg-indigo-50'
    },
    warning: {
      bg: 'bg-amber-500 text-slate-950 border-amber-600',
      icon: AlertTriangle,
      badge: 'bg-amber-600/70 text-slate-950',
      btn: 'bg-slate-950 text-white hover:bg-slate-800'
    },
    alert: {
      // Soft rose background instead of solid red
      bg: 'bg-rose-50 text-rose-900 border-rose-200',
      icon: AlertCircle,
      badge: 'bg-rose-100 text-rose-800 border border-rose-200',
      btn: 'bg-rose-700 text-white hover:bg-rose-800'
    },
    success: {
      bg: 'bg-emerald-600 text-white border-emerald-700',
      icon: CheckCircle,
      badge: 'bg-emerald-700/80 text-white',
      btn: 'bg-white text-emerald-700 hover:bg-emerald-50'
    }
  }[announcement.type || 'info'];

  const IconComponent = styleConfig.icon;

  return (
    <div className={`w-full py-2.5 px-4 text-xs sm:text-sm font-medium border-b shadow-xs transition-all ${styleConfig.bg}`}>
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <IconComponent className="w-4 h-4 shrink-0" />
          {announcement.title && (
            <span className={`font-bold px-2 py-0.5 rounded text-[11px] uppercase tracking-wide shrink-0 ${styleConfig.badge}`}>
              {announcement.title}
            </span>
          )}
          <span className="truncate">{announcement.message}</span>
          {announcement.linkUrl && (
            <Link
              href={announcement.linkUrl}
              className={`hidden sm:inline-flex items-center gap-1 font-bold text-xs px-2.5 py-1 rounded-lg transition-colors shrink-0 ${styleConfig.btn}`}
            >
              <span>{announcement.linkLabel || 'Learn more'}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {announcement.linkUrl && (
            <Link
              href={announcement.linkUrl}
              className={`sm:hidden inline-flex items-center gap-1 font-bold text-xs px-2 py-0.5 rounded transition-colors ${styleConfig.btn}`}
            >
              <span>{announcement.linkLabel || 'View'}</span>
            </Link>
          )}
          {announcement.dismissible && (
            <button
              onClick={handleDismiss}
              aria-label="Dismiss banner"
              className="p-1 rounded-md opacity-80 hover:opacity-100 hover:bg-black/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
