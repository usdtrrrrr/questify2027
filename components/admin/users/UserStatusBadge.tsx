'use client';

import React from 'react';
import { Lock, UserX, Circle, type LucideIcon } from 'lucide-react';
import { UserStatus } from './types';

export interface StatusBadgeStyle {
  bg: string;
  text: string;
  border: string;
  classes: string;
  selectClasses: string;
  label: string;
  icon: LucideIcon;
}

export function getStatusBadgeStyle(status?: string | null): StatusBadgeStyle {
  const s = (status || 'active').toLowerCase();
  switch (s) {
    case 'suspended':
      return {
        bg: 'bg-amber-50',
        text: 'text-amber-700',
        border: 'border-amber-200',
        classes: 'bg-amber-50 text-amber-700 border-amber-200',
        selectClasses: 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100',
        label: 'Tạm khóa',
        icon: Lock
      };
    case 'inactive':
      return {
        bg: 'bg-slate-100',
        text: 'text-slate-600',
        border: 'border-slate-200',
        classes: 'bg-slate-100 text-slate-600 border-slate-200',
        selectClasses: 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200',
        label: 'Ngừng hoạt động',
        icon: UserX
      };
    case 'active':
    default:
      return {
        bg: 'bg-emerald-50',
        text: 'text-emerald-700',
        border: 'border-emerald-200',
        classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        selectClasses: 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100',
        label: 'Hoạt động',
        icon: Circle
      };
  }
}

export interface UserStatusBadgeProps {
  status?: UserStatus | string | null;
  size?: 'xs' | 'sm' | 'md';
  variant?: 'badge' | 'pill';
  showIcon?: boolean;
  label?: string;
  className?: string;
}

export function UserStatusBadge({
  status = 'active',
  size = 'md',
  variant = 'badge',
  showIcon = true,
  label,
  className = ''
}: UserStatusBadgeProps) {
  const style = getStatusBadgeStyle(status);
  const Icon = style.icon;
  const displayLabel = label || style.label;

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
