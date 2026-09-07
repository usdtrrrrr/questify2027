'use client';

import Link from 'next/link';
import { ArrowUpRight, Shield, GraduationCap, User as UserIcon } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface AdminUserRolesChartProps {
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
  userPct
}: AdminUserRolesChartProps) {
  const { t } = useLanguage();

  // SVG Donut parameters
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const adminOffset = 0;
  const adminDash = (adminPct / 100) * circumference;
  const educatorOffset = -adminDash;
  const educatorDash = (educatorPct / 100) * circumference;
  const userOffset = -(adminDash + educatorDash);
  const userDash = (userPct / 100) * circumference;

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-bold text-[#1E1B4B]">{t('admin.userRolesBreakdown')}</h2>
          <p className="text-xs text-gray-400">{t('admin.distributionAcrossPlatform')}</p>
        </div>
        <Link
          href="/admin/users"
          className="text-xs font-bold text-[#4F46E5] hover:underline flex items-center gap-0.5"
        >
          {t('admin.manage')} <ArrowUpRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Donut Chart & Percentages */}
      <div className="flex items-center justify-center gap-6 py-2 my-1">
        <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
          <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
            {/* Background ring */}
            <circle
              cx="50"
              cy="50"
              r={radius}
              className="stroke-gray-100"
              strokeWidth="12"
              fill="transparent"
            />
            {/* Students ring (Indigo) */}
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke="#4F46E5"
              strokeWidth="12"
              strokeDasharray={`${userDash} ${circumference}`}
              strokeDashoffset={userOffset}
              fill="transparent"
              className="transition-all duration-500"
            />
            {/* Educators ring (Amber) */}
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke="#F59E0B"
              strokeWidth="12"
              strokeDasharray={`${educatorDash} ${circumference}`}
              strokeDashoffset={educatorOffset}
              fill="transparent"
              className="transition-all duration-500"
            />
            {/* Admin ring (Purple) */}
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke="#8B5CF6"
              strokeWidth="12"
              strokeDasharray={`${adminDash} ${circumference}`}
              strokeDashoffset={adminOffset}
              fill="transparent"
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-base font-black text-[#1E1B4B]">{totalUsers}</span>
            <span className="text-[10px] font-bold text-gray-400 uppercase">{t('admin.users')}</span>
          </div>
        </div>

        {/* Mini Legend */}
        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6] shrink-0"></span>
            <span className="text-gray-600 font-medium">{t('admin.admins')} ({adminPct}%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] shrink-0"></span>
            <span className="text-gray-600 font-medium">{t('admin.educators')} ({educatorPct}%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4F46E5] shrink-0"></span>
            <span className="text-gray-600 font-medium">{t('admin.studentsUsers')} ({userPct}%)</span>
          </div>
        </div>
      </div>

      {/* Individual Role Proportional Bars with Distinct Badges */}
      <div className="space-y-3 mt-4 pt-4 border-t border-gray-100">
        {/* Admins */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="inline-flex items-center gap-1 font-bold text-purple-800 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
              <Shield className="w-3 h-3 text-purple-600" /> {t('admin.admins')}
            </span>
            <span className="font-mono font-bold text-gray-700">
              {adminCount} <span className="text-gray-400 font-normal">({adminPct}%)</span>
            </span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-[#8B5CF6] h-2 rounded-full transition-all duration-500"
              style={{ width: `${Math.max(adminPct, 4)}%` }}
            ></div>
          </div>
        </div>

        {/* Educators */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
              <GraduationCap className="w-3 h-3 text-amber-600" /> {t('admin.educators')}
            </span>
            <span className="font-mono font-bold text-gray-700">
              {educatorCount} <span className="text-gray-400 font-normal">({educatorPct}%)</span>
            </span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-[#F59E0B] h-2 rounded-full transition-all duration-500"
              style={{ width: `${Math.max(educatorPct, 4)}%` }}
            ></div>
          </div>
        </div>

        {/* Users */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="inline-flex items-center gap-1 font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
              <UserIcon className="w-3 h-3 text-indigo-600" /> {t('admin.studentsUsers')}
            </span>
            <span className="font-mono font-bold text-gray-700">
              {userCount} <span className="text-gray-400 font-normal">({userPct}%)</span>
            </span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-[#4F46E5] h-2 rounded-full transition-all duration-500"
              style={{ width: `${Math.max(userPct, 4)}%` }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
}
