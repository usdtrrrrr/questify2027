/**
 * NavigationTabs Component
 *
 * Renders the top-level navigation bar for the Admin portal, allowing seamless
 * routing between Overview, Users, Tests, Questions, Results, and Settings.
 *
 * Props: None (Derives active state from current pathname).
 *
 * Render Logic:
 * - High-Contrast Monolith design with dark neutral containers and zero borders.
 * - Active tab highlights with gold text and a distinct gold glow effect.
 * - Smooth hover transitions (transition-colors duration-300) between tabs.
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function NavigationTabs() {
  const pathname = usePathname();
  const { t } = useLanguage();

  const tabs = [
    { name: t('admin.overview') || 'Overview', href: '/admin', exact: true },
    { name: t('admin.users') || 'Users', href: '/admin/users' },
    { name: t('admin.groups') || 'Groups', href: '/admin/groups' },
    { name: t('admin.categories') || 'Categories', href: '/admin/categories' },
    { name: t('admin.tests') || 'Assessments', href: '/admin/tests' },
    { name: t('admin.questions') || 'Questions Bank', href: '/admin/questions' },
    { name: t('admin.results') || 'Results', href: '/admin/results' },
    { name: t('admin.attempts') || 'Attempts', href: '/admin/attempts' },
    { name: t('admin.siteSettings') || 'Site Settings', href: '/admin/settings' },
  ];

  return (
    <nav className="flex items-center gap-1.5 p-1.5 bg-white border border-slate-200/80 rounded-2xl overflow-x-auto shadow-xs">
      {tabs.map((tab) => {
        const isActive = tab.exact
          ? pathname === tab.href
          : (pathname?.startsWith(tab.href) || false);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl whitespace-nowrap transition-colors duration-200 ${
              isActive
                ? 'bg-primary/10 text-primary font-extrabold'
                : 'text-slate-500 hover:text-ink hover:bg-slate-50'
            }`}
          >
            {tab.name}
          </Link>
        );
      })}
    </nav>
  );
}
