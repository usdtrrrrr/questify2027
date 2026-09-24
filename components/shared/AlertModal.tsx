'use client';

import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message: string;
  type?: 'error' | 'warning' | 'info' | 'success';
  confirmLabel?: string;
}

export function AlertModal({
  isOpen,
  onClose,
  title,
  message,
  type = 'info',
  confirmLabel
}: AlertModalProps) {
  const { t } = useLanguage();

  if (!isOpen) return null;

  const config = {
    error: {
      icon: AlertCircle,
      iconBg: 'bg-rose-50 text-rose-600 border-rose-200',
      btnBg: 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20',
      defaultTitle: t('common.error', undefined, 'Error')
    },
    warning: {
      icon: AlertTriangle,
      iconBg: 'bg-amber-50 text-amber-600 border-amber-200',
      btnBg: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20',
      defaultTitle: t('common.warning', undefined, 'Warning')
    },
    success: {
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      btnBg: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20',
      defaultTitle: t('common.saved', undefined, 'Success')
    },
    info: {
      icon: Info,
      iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-200',
      btnBg: 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20',
      defaultTitle: t('common.notice', undefined, 'Notification')
    }
  }[type];

  const IconComponent = config.icon;
  const displayTitle = title || config.defaultTitle;
  const buttonText = confirmLabel || t('common.close', undefined, 'Close');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="alert-modal-title"
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col p-6 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${config.iconBg}`}>
            <IconComponent className="w-6 h-6" />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            aria-label={t('common.close', undefined, 'Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2 mb-6">
          <h3 id="alert-modal-title" className="text-lg font-bold text-slate-900 leading-snug">
            {displayTitle}
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
            {message}
          </p>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs shadow-sm transition-colors cursor-pointer ${config.btnBg}`}
          >
            {buttonText}
          </button>
        </div>
      </div>
    </div>
  );
}
