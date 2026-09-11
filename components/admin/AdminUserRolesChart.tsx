/**
 * AdminUserRolesChart Component
 *
 * Renders the administrative user role breakdown with an interactive SVG donut chart
 * and metric percentages for Administrators, Educators, and Learners.
 *
 * Props:
 * - totalUsers: Total user count across the entire platform.
 * - adminCount / educatorCount / userCount: Numerical counts per role.
 * - adminPct / educatorPct / userPct: Proportional percentage per role.
 *
 * Render Logic:
 * - High-Contrast Monolith presentation with bg-neutral-900 and zero borders.
 * - Monospace typography (font-mono) for all user counts and percentages.
 * - Gold accent glow on top-level metrics and navigation links.
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Shield, GraduationCap, User as UserIcon } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface AdminUserRolesChartProps {
  totalUsers: number;
  adminCount: number;
  educatorCount: number;
  userCount: number;
  adminPct: number;
  educatorPct: number;
  userPct: number;
}

export function AdminUserRolesChart({
  totalUsers,
  adminCount,
  educatorCount,
  userCount,
  adminPct,
  educatorPct,
  userPct,
}: AdminUserRolesChartProps) {
  const { t } = useLanguage();

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const adminOffset = 0;
  const adminDash = (adminPct / 100) * circumference;
  const educatorOffset = -adminDash;
  const educatorDash = (educatorPct / 100) * circumference;
  const userOffset = -(adminDash + educatorDash);
  const userDash = (userPct / 100) * circumference;

  const roles = [
    {
      label: t('admin.students') || 'Learners',
      count: userCount,
      pct: userPct,
      icon: <UserIcon className="w-3.5 h-3.5 text-primary" />,
      colorClass: 'bg-primary',
    },
    {
      label: t('admin.educators') || 'Educators',
      count: educatorCount,
      pct: educatorPct,
      icon: <GraduationCap className="w-3.5 h-3.5 text-accent" />,
      colorClass: 'bg-accent',
    },
    {
      label: t('admin.administrators') || 'Admins',
      count: adminCount,
      pct: adminPct,
      icon: <Shield className="w-3.5 h-3.5 text-purple-400" />,
      colorClass: 'bg-purple-500',
    },
  ];

  return (
    <div className="bg-white border border-slate-200/80 p-5 rounded-2xl animate-[fade-in-up_0.4s_ease-out_forwards] delay-150">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-bold text-ink tracking-tight">
            {t('admin.userRolesBreakdown') || 'User Roles Distribution'}
          </h2>
          <p className="text-xs text-slate-500 font-sans mt-0.5">
            {t('admin.distributionAcrossPlatform') || 'Platform demographic composition'}
          </p>
        </div>
        <Link
          href="/admin/users"
          className="text-xs font-bold text-primary hover:text-primary/90 flex items-center gap-0.5 transition-colors"
        >
          {t('admin.manage') || 'Manage'} <ArrowUpRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="flex items-center justify-center gap-6 py-2">
        <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
          <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r={radius} className="stroke-slate-100" strokeWidth="12" fill="transparent" />
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke="var(--color-primary)"
              strokeWidth="12"
              strokeDasharray={`${userDash} ${circumference}`}
              strokeDashoffset={userOffset}
              fill="transparent"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke="var(--color-accent)"
              strokeWidth="12"
              strokeDasharray={`${educatorDash} ${circumference}`}
              strokeDashoffset={educatorOffset}
              fill="transparent"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke="#A855F7"
              strokeWidth="12"
              strokeDasharray={`${adminDash} ${circumference}`}
              strokeDashoffset={adminOffset}
              fill="transparent"
            />
          </svg>
          <div className="absolute flex flex-col items-center justify-center">
            <span className="font-mono text-lg font-black text-ink">{totalUsers}</span>
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Total</span>
          </div>
        </div>

        <div className="flex-1 space-y-2">
          {roles.map((item) => (
            <div key={item.label} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${item.colorClass}`} />
                <span className="text-slate-600 font-sans">{item.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-ink">{item.count}</span>
                <span className="font-mono text-slate-400 text-[11px]">({item.pct}%)</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
