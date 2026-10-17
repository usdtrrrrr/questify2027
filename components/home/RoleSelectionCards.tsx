'use client';

import React from 'react';
import Link from 'next/link';
import { GraduationCap, School, ArrowRight, Sparkles } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function RoleSelectionCards() {
  const { t, locale } = useLanguage();

  return (
    <div className="w-full flex flex-col gap-3.5" id="hero-role-selection-cards">
      {/* Role 1: Học sinh (Student) */}
      <Link
        href="/student-login"
        id="hero-role-card-student"
        className="group relative flex items-center gap-4 p-4 sm:p-5 rounded-2xl bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border-2 border-indigo-500/30 hover:border-indigo-600 shadow-xl hover:shadow-2xl hover:scale-[1.015] active:scale-[0.99] transition-all cursor-pointer text-left overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-indigo-500/20 transition-all" />
        
        {/* Left Icon */}
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/30 shrink-0 group-hover:scale-105 transition-transform">
          <GraduationCap className="w-6 h-6" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
              {t('home.roleStudentTitle') || 'Dành cho Học sinh'}
            </h3>
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              <Sparkles className="w-2.5 h-2.5 text-amber-500" />
              HOT
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 leading-snug">
            {t('home.roleStudentDesc') || 'Đăng nhập nhanh bằng Mã học sinh hoặc tài khoản được cấp.'}
          </p>
          <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-0.5 transition-transform">
            <span>{t('home.roleStudentCta') || 'Vào làm bài ngay'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </Link>

      {/* Role 2: Giáo viên / Quản trị (Teacher / Admin) */}
      <Link
        href="/login"
        id="hero-role-card-teacher"
        className="group relative flex items-center gap-4 p-4 sm:p-5 rounded-2xl bg-white/90 dark:bg-slate-900/80 backdrop-blur-md border-2 border-slate-200/90 dark:border-slate-800 hover:border-amber-500 shadow-lg hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer text-left overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-amber-500/15 transition-all" />

        {/* Left Icon */}
        <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/25 shrink-0 group-hover:scale-105 transition-transform">
          <School className="w-6 h-6" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors truncate mb-1">
            {t('home.roleTeacherTitle') || 'Dành cho Giáo viên & Quản trị'}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 leading-snug">
            {t('home.roleTeacherDesc') || 'Quản lý đề thi, giao mã lớp học và theo dõi tiến độ.'}
          </p>
          <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400 group-hover:translate-x-0.5 transition-transform">
            <span>{t('home.roleTeacherCta') || 'Đăng nhập hệ thống'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </Link>
    </div>
  );
}

export default RoleSelectionCards;
