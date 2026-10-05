'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Lock, UserX, ChevronDown, Check, Loader2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface UserStatusSelectProps {
  value: string;
  disabled?: boolean;
  loading?: boolean;
  title?: string;
  onChange: (newStatus: string) => void;
}

const GreenDotIcon = ({ className }: { className?: string }) => (
  <span className={`w-2 h-2 rounded-full bg-emerald-500 inline-block shrink-0 shadow-2xs ${className || ''}`} />
);

const STATUSES = [
  {
    id: 'active',
    labelKey: 'admin.statusActive',
    icon: GreenDotIcon,
    bgClass: 'bg-emerald-50 hover:bg-emerald-100/80 text-emerald-700 border-emerald-200/80',
    itemClass: 'hover:bg-emerald-50 text-emerald-700',
    activeClass: 'bg-emerald-50 text-emerald-800 font-bold'
  },
  {
    id: 'suspended',
    labelKey: 'admin.statusSuspended',
    icon: Lock,
    bgClass: 'bg-amber-50 hover:bg-amber-100/80 text-amber-700 border-amber-200/80',
    itemClass: 'hover:bg-amber-50 text-amber-700',
    activeClass: 'bg-amber-50 text-amber-800 font-bold'
  },
  {
    id: 'inactive',
    labelKey: 'admin.statusInactive',
    icon: UserX,
    bgClass: 'bg-slate-100 hover:bg-slate-200/80 text-slate-600 border-slate-200/80',
    itemClass: 'hover:bg-slate-50 text-slate-700',
    activeClass: 'bg-slate-100 text-slate-800 font-bold'
  }
];

export function UserStatusSelect({ value, disabled, loading, title, onChange }: UserStatusSelectProps) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentStatus = STATUSES.find((s) => s.id === (value || 'active').toLowerCase()) || STATUSES[0];
  const CurrentIcon = currentStatus.icon;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSelect = (statusId: string) => {
    if (statusId !== value) {
      onChange(statusId);
    }
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      <button
        type="button"
        disabled={disabled || loading}
        onClick={() => setIsOpen((prev) => !prev)}
        title={title || t(currentStatus.labelKey)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-xl border transition-all shadow-2xs cursor-pointer ${
          currentStatus.bgClass
        } ${disabled ? 'opacity-60 cursor-not-allowed' : ''} ${loading ? 'opacity-70 cursor-wait' : ''}`}
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        ) : (
          <CurrentIcon className="w-3.5 h-3.5 shrink-0" />
        )}
        <span className="truncate max-w-[85px]">
          {t(currentStatus.labelKey)}
        </span>
        <ChevronDown className={`w-3 h-3 transition-transform opacity-70 shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && !disabled && (
        <div className="absolute left-0 mt-1.5 w-48 bg-white rounded-xl shadow-xl border border-gray-200 py-1.5 z-50 animate-in fade-in-50 zoom-in-95 duration-100">
          <div className="px-3 py-1 text-[10px] font-black uppercase tracking-wider text-gray-400 border-b border-gray-100 mb-1">
            {t('admin.status')}
          </div>
          {STATUSES.map((status) => {
            const Icon = status.icon;
            const isSelected = status.id === currentStatus.id;
            return (
              <button
                key={status.id}
                type="button"
                onClick={() => handleSelect(status.id)}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected ? status.activeClass : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${status.bgClass}`}>
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                  </div>
                  <span className="font-bold">{t(status.labelKey)}</span>
                </div>
                {isSelected && <Check className="w-4 h-4 text-emerald-600 shrink-0 ml-2" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
