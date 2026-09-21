'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { Layers, Users } from 'lucide-react';

export function EducatorNavigationTabs() {
  const pathname = usePathname();
  const { t } = useLanguage();

  const tabs = [
    {
      name: t('educator.assessmentsTab') || 'Assessments',
      href: '/educator',
      exact: true,
      icon: Layers
    },
    {
      name: t('educator.groupsTab') || 'Groups',
      href: '/educator/groups',
      exact: false,
      icon: Users
    }
  ];

  return (
    <nav className="flex items-center gap-1.5 p-1.5 bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-xs" id="educator-navigation-tabs">
      {tabs.map((tab) => {
        const isActive = tab.exact
          ? pathname === tab.href
          : (pathname?.startsWith(tab.href) || false);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl whitespace-nowrap transition-colors duration-200 ${
              isActive
                ? 'bg-primary/10 text-primary font-extrabold'
                : 'text-slate-500 hover:text-ink hover:bg-slate-50'
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            <span>{tab.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
