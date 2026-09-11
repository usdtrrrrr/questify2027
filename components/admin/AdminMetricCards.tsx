/**
 * AdminMetricCards Component
 *
 * Renders the top-level 5-column metric cards grid for the Admin Dashboard,
 * displaying aggregate platform totals and key performance benchmarks.
 *
 * Props:
 * - totalUsers: Count of all registered platform accounts.
 * - totalTests: Count of authored/published assessments.
 * - totalQuestions: Total questions in the system question bank.
 * - totalSubmissions: Total assessment completion records.
 * - avgScore: Platform-wide average student score percentage.
 * - passRate: Platform-wide passing rate percentage.
 *
 * Render Logic:
 * - Composes individual StatCard instances with staggered animation delays.
 * - Applies monospace typography and strategic gold accent for critical metrics.
 */

'use client';

import React from 'react';
import { Users, FileText, HelpCircle, Activity, Award, TrendingUp, Layers, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { StatCard } from './StatCard';

export interface AdminMetricCardsProps {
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
  passRate,
}: AdminMetricCardsProps) {
  const { t } = useLanguage();

  return (
    <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      <StatCard
        label={t('admin.totalUsers') || 'Total Users'}
        value={totalUsers}
        icon={<Users className="w-4 h-4" />}
        subText={t('admin.activeBadge') || 'Active Accounts'}
        subIcon={<TrendingUp className="w-3 h-3 text-neutral-400" />}
        href="/admin/users"
        delayClass="delay-100"
      />

      <StatCard
        label={t('admin.totalTests') || 'Total Tests'}
        value={totalTests}
        icon={<FileText className="w-4 h-4" />}
        subText={t('admin.publishedBadge') || 'Published'}
        subIcon={<TrendingUp className="w-3 h-3 text-neutral-400" />}
        href="/admin/tests"
        delayClass="delay-150"
      />

      <StatCard
        label={t('admin.questionsBank') || 'Question Bank'}
        value={totalQuestions}
        icon={<HelpCircle className="w-4 h-4" />}
        subText={t('admin.activeBankBadge') || 'Active Items'}
        subIcon={<Layers className="w-3 h-3 text-neutral-400" />}
        href="/admin/questions"
        delayClass="delay-200"
      />

      <StatCard
        label={t('admin.submissionsMetric') || 'Submissions'}
        value={totalSubmissions}
        icon={<Activity className="w-4 h-4" />}
        subText={t('admin.completionsBadge') || 'Completed'}
        subIcon={<TrendingUp className="w-3 h-3 text-neutral-400" />}
        href="/admin/results"
        delayClass="delay-250"
      />

      <StatCard
        label={t('admin.avgPerformance') || 'Platform Benchmarks'}
        value={`${avgScore}%`}
        icon={<Award className="w-4 h-4" />}
        subText={`${passRate}% ${t('admin.passRate') || 'Pass Rate'}`}
        subIcon={<CheckCircle2 className="w-3 h-3 text-yellow-500" />}
        delayClass="delay-300"
        isHighlighted={true}
      />
    </section>
  );
}
