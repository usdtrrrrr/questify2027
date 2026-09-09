'use client';

import Link from 'next/link';
import { 
  Users, 
  FileText, 
  HelpCircle, 
  Activity, 
  TrendingUp, 
  Award, 
  CheckCircle2, 
  ArrowUpRight, 
  Layers 
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface AdminMetricCardsProps {
  totalUsers: number;
  totalTests: number;
  totalQuestions: number;
  totalSubmissions: number;
  avgScore: number;
  passRate: number;
}

export function AdminMetricCards({
  totalUsers,
  totalTests,
  totalQuestions,
  totalSubmissions,
  avgScore,
  passRate
}: AdminMetricCardsProps) {
  const { t } = useLanguage();

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {/* Total Users */}
      <Link
        href="/admin/users"
        className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs hover:shadow-md hover:border-primary/40 transition-all group flex flex-col justify-between"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('admin.totalUsers')}</span>
          <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
            <Users className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-2xl font-black text-ink">{totalUsers}</p>
          <div className="flex items-center justify-between mt-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-success">
              <TrendingUp className="w-3 h-3" /> {t('admin.activeBadge')}
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-primary transition-colors" />
          </div>
        </div>
      </Link>

      {/* Total Tests */}
      <Link
        href="/admin/tests"
        className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs hover:shadow-md hover:border-success/40 transition-all group flex flex-col justify-between"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('admin.totalTests')}</span>
          <div className="w-8 h-8 rounded-xl bg-success/10 text-success flex items-center justify-center group-hover:scale-110 transition-transform">
            <FileText className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-2xl font-black text-ink">{totalTests}</p>
          <div className="flex items-center justify-between mt-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-success">
              <TrendingUp className="w-3 h-3" /> {t('admin.publishedBadge')}
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-success transition-colors" />
          </div>
        </div>
      </Link>

      {/* Total Questions */}
      <Link
        href="/admin/questions"
        className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs hover:shadow-md hover:border-accent/40 transition-all group flex flex-col justify-between"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('admin.questionsBank')}</span>
          <div className="w-8 h-8 rounded-xl bg-accent/10 text-accent flex items-center justify-center group-hover:scale-110 transition-transform">
            <HelpCircle className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-2xl font-black text-ink">{totalQuestions}</p>
          <div className="flex items-center justify-between mt-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
              <Layers className="w-3 h-3 text-slate-400" /> {t('admin.activeBankBadge')}
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-accent transition-colors" />
          </div>
        </div>
      </Link>

      {/* Quiz Submissions */}
      <Link
        href="/admin/tests"
        className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs hover:shadow-md hover:border-danger/40 transition-all group flex flex-col justify-between"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('admin.submissionsMetric')}</span>
          <div className="w-8 h-8 rounded-xl bg-danger/10 text-danger flex items-center justify-center group-hover:scale-110 transition-transform">
            <Activity className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-2xl font-black text-ink">{totalSubmissions}</p>
          <div className="flex items-center justify-between mt-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-success">
              <TrendingUp className="w-3 h-3" /> {t('admin.completionsBadge')}
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-danger transition-colors" />
          </div>
        </div>
      </Link>

      {/* Average Score & Pass Rate Metric */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs col-span-2 sm:col-span-1 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('admin.avgPerformance')}</span>
          <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Award className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-2xl font-black text-ink">{avgScore}%</p>
          <div className="flex items-center justify-between mt-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-success">
              <CheckCircle2 className="w-3 h-3" /> {passRate}% {t('admin.passRate')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
