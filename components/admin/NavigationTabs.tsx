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
    { name: t('admin.tests') || 'Assessments', href: '/admin/tests' },
    { name: t('admin.questions') || 'Questions Bank', href: '/admin/questions' },
    { name: t('admin.results') || 'Results', href: '/admin/results' },
    { name: t('admin.siteSettings') || 'Site Settings', href: '/admin/settings' },
  ];

  return (
    <nav className="flex items-center gap-1.5 p-1.5 bg-neutral-900 rounded-2xl overflow-x-auto">
      {tabs.map((tab) => {
        const isActive = tab.exact
          ? pathname === tab.href
          : (pathname?.startsWith(tab.href) || false);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`px-4 py-2.5 text-xs font-bold rounded-xl whitespace-nowrap transition-colors duration-300 ${
              isActive
                ? 'bg-neutral-800 text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.5)]'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50'
            }`}
          >
            {tab.name}
          </Link>
        );
      })}
    </nav>
  );
}
