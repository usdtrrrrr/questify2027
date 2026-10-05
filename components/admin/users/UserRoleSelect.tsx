'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Shield, BookOpen, GraduationCap, ChevronDown, Check, Loader2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface UserRoleSelectProps {
  value: string;
  disabled?: boolean;
  loading?: boolean;
  onChange: (newRole: string) => void;
}

const ROLES = [
  {
    id: 'user',
    labelKey: 'admin.roleStudent',
    shortLabelKey: 'admin.roleStudent',
    icon: GraduationCap,
    bgClass: 'bg-purple-50 hover:bg-purple-100/80 text-purple-700 border-purple-200/80',
    itemClass: 'hover:bg-purple-50 text-purple-700',
    activeClass: 'bg-purple-50 text-purple-800 font-bold',
    dotColor: 'bg-purple-500'
  },
  {
    id: 'educator',
    labelKey: 'admin.roleEducator',
    shortLabelKey: 'admin.roleEducator',
    icon: BookOpen,
    bgClass: 'bg-orange-50 hover:bg-orange-100/80 text-orange-700 border-orange-200/80',
    itemClass: 'hover:bg-orange-50 text-orange-700',
    activeClass: 'bg-orange-50 text-orange-800 font-bold',
    dotColor: 'bg-orange-500'
  },
  {
    id: 'admin',
    labelKey: 'admin.roleAdmin',
    shortLabelKey: 'admin.roleAdmin',
    icon: Shield,
    bgClass: 'bg-indigo-50 hover:bg-indigo-100/80 text-indigo-900 border-indigo-200/80',
    itemClass: 'hover:bg-indigo-50 text-indigo-900',
    activeClass: 'bg-indigo-50 text-indigo-950 font-bold',
    dotColor: 'bg-indigo-600'
  }
];

export function UserRoleSelect({ value, disabled, loading, onChange }: UserRoleSelectProps) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentRole = ROLES.find((r) => r.id === (value || 'user').toLowerCase()) || ROLES[0];
  const CurrentIcon = currentRole.icon;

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

  const handleSelect = (roleId: string) => {
    if (roleId !== value) {
      onChange(roleId);
    }
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      <button
        type="button"
        disabled={disabled || loading}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-xl border transition-all shadow-2xs cursor-pointer ${
          currentRole.bgClass
        } ${disabled ? 'opacity-60 cursor-not-allowed' : ''} ${loading ? 'opacity-70 cursor-wait' : ''}`}
        title={t(currentRole.labelKey)}
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        ) : (
          <CurrentIcon className="w-3.5 h-3.5 shrink-0" />
        )}
        <span className="truncate max-w-[90px]">
          {t(currentRole.shortLabelKey) || t(currentRole.labelKey)}
        </span>
        <ChevronDown className={`w-3 h-3 transition-transform opacity-70 shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && !disabled && (
        <div className="absolute left-0 mt-1.5 w-52 bg-white rounded-xl shadow-xl border border-gray-200 py-1.5 z-50 animate-in fade-in-50 zoom-in-95 duration-100">
          <div className="px-3 py-1 text-[10px] font-black uppercase tracking-wider text-gray-400 border-b border-gray-100 mb-1">
            {t('admin.role')}
          </div>
          {ROLES.map((role) => {
            const Icon = role.icon;
            const isSelected = role.id === currentRole.id;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => handleSelect(role.id)}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected ? role.activeClass : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${role.bgClass}`}>
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                  </div>
                  <span className="font-bold">{t(role.labelKey)}</span>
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
