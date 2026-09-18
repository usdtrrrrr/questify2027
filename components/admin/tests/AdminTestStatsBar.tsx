'use client';

import React from 'react';
import { Layers, CheckCircle2, Lock, BookOpen, HelpCircle } from 'lucide-react';
import type { AdminTestItem } from '@/hooks/useAdminTests';

interface AdminTestStatsBarProps {
  tests: AdminTestItem[];
}

export function AdminTestStatsBar({ tests }: AdminTestStatsBarProps) {
  const totalTests = tests.length;
  const publishedCount = tests.filter((t) => t.is_published).length;
  const codeProtectedCount = tests.filter((t) => {
    const rawCode = t.accessCode || (Array.isArray(t.accessCodes) && t.accessCodes.length > 0 ? t.accessCodes[0]?.code : '');
    const hasCode = typeof rawCode === 'string' && rawCode.trim().length > 0;
    const userCount = Array.isArray(t.allowedUsers) ? t.allowedUsers.length : 0;
    const isExplicitPublic = t.visibility === 'public' || t.accessControl === 'public' || t.isPublic === true;
    return !isExplicitPublic && (hasCode || userCount > 0);
  }).length;

  const dualModeCount = tests.filter((t) => {
    const modes = Array.isArray(t.allowedModes) ? t.allowedModes : ['test'];
    return modes.includes('train') && modes.includes('test');
  }).length;

  const totalQuestions = tests.reduce((acc, t) => acc + (t.questionCount || 0), 0);

  const stats = [
    {
      id: 'stat-total-tests',
      label: 'Total Assessments',
      value: totalTests,
      subtext: 'Curriculum & Custom',
      icon: Layers,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50 border-indigo-100'
    },
    {
      id: 'stat-published-tests',
      label: 'Published Online',
      value: publishedCount,
      subtext: `${totalTests > 0 ? Math.round((publishedCount / totalTests) * 100) : 0}% Active Fleet`,
      icon: CheckCircle2,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50 border-emerald-100'
    },
    {
      id: 'stat-protected-tests',
      label: 'Passcode Protected',
      value: codeProtectedCount,
      subtext: 'Code or User Limited',
      icon: Lock,
      color: 'text-amber-600',
      bg: 'bg-amber-50 border-amber-100'
    },
    {
      id: 'stat-dualmode-tests',
      label: 'Dual Mode Ready',
      value: dualModeCount,
      subtext: 'Train + Test enabled',
      icon: BookOpen,
      color: 'text-purple-600',
      bg: 'bg-purple-50 border-purple-100'
    },
    {
      id: 'stat-total-questions',
      label: 'Question Assets',
      value: totalQuestions,
      subtext: 'Total across all tests',
      icon: HelpCircle,
      color: 'text-sky-600',
      bg: 'bg-sky-50 border-sky-100'
    }
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4" id="admin-test-stats-grid">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.id}
            id={stat.id}
            className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-all duration-200"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{stat.label}</span>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center border ${stat.bg}`}>
                <Icon className={`w-4 h-4 ${stat.color}`} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 leading-none tracking-tight">
                {stat.value.toLocaleString()}
              </div>
              <p className="text-[11px] font-medium text-slate-400 mt-1 truncate">{stat.subtext}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
