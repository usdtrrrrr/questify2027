'use client';

import React from 'react';
import { Shield, GraduationCap, User as UserIcon, type LucideIcon } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { getRoleI18nLabel } from '@/lib/utils/profile-helpers';

export interface RoleBadgeStyle {
  bg: string;
  text: string;
  border: string;
  classes: string;
  selectClasses: string;
  label: string;
  icon: LucideIcon;
}

export function getRoleBadgeStyle(role?: string | null): RoleBadgeStyle {
  const r = (role || 'user').toLowerCase();
  switch (r) {
    case 'admin':
      return {
        bg: 'bg-indigo-50',
        text: 'text-indigo-900',
        border: 'border-indigo-200',
        classes: 'bg-indigo-50 text-indigo-900 border-indigo-200 font-bold',
        selectClasses: 'bg-indigo-50 text-indigo-900 border-indigo-300 hover:bg-indigo-100',
        label: 'Quản trị viên',
        icon: Shield
      };
    case 'educator':
    case 'teacher':
      return {
        bg: 'bg-orange-50',
        text: 'text-orange-700',
        border: 'border-orange-200',
        classes: 'bg-orange-50 text-orange-700 border-orange-200 font-bold',
        selectClasses: 'bg-orange-50 text-orange-800 border-orange-300 hover:bg-orange-100',
        label: 'Giáo viên',
        icon: GraduationCap
      };
    default:
      return {
        bg: 'bg-purple-50',
        text: 'text-purple-700',
        border: 'border-purple-200',
        classes: 'bg-purple-50 text-purple-700 border-purple-200 font-bold',
        selectClasses: 'bg-purple-50 text-purple-800 border-purple-300 hover:bg-purple-100',
        label: 'Học sinh',
        icon: UserIcon
      };
  }
}

export interface UserRoleBadgeProps {
  role?: string | null;
  size?: 'xs' | 'sm' | 'md';
  variant?: 'badge' | 'pill';
  showIcon?: boolean;
  label?: string;
  className?: string;
}

export function UserRoleBadge({
  role,
  size = 'md',
  variant = 'badge',
  showIcon = true,
  label,
  className = ''
}: UserRoleBadgeProps) {
  const { t } = useLanguage();
  const style = getRoleBadgeStyle(role);
  const Icon = style.icon;
  const displayLabel = label || getRoleI18nLabel(role, t);

  const sizeClasses = {
    xs: 'px-2 py-0.5 text-[10px] gap-1',
    sm: 'px-2.5 py-1 text-xs gap-1.5',
    md: 'px-2.5 py-1 text-xs gap-1.5'
  }[size];

  const roundedClasses = variant === 'pill' ? 'rounded-full' : 'rounded-lg';
  const iconSizes = {
    xs: 'w-3 h-3',
    sm: 'w-3.5 h-3.5',
    md: 'w-3.5 h-3.5'
  }[size];

  return (
    <span
      className={`inline-flex items-center font-bold border ${style.classes} ${sizeClasses} ${roundedClasses} ${className}`}
    >
      {showIcon && <Icon className={`${iconSizes} shrink-0`} />}
      <span>{displayLabel}</span>
    </span>
  );
}
