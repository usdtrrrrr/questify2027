'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function AdminNav() {
  const pathname = usePathname();
  const { t } = useLanguage();

  const tabs = [
    { name: t('admin.overview'), href: '/admin', exact: true },
    { name: t('admin.users'), href: '/admin/users' },
    { name: t('admin.tests'), href: '/admin/tests' },
    { name: t('admin.questions'), href: '/admin/questions' },
    { name: t('admin.results'), href: '/admin/results' },
    { name: t('admin.siteSettings'), href: '/admin/settings' },
  ];

  return (
    <div className="flex space-x-1 border-b border-gray-200 mb-8 overflow-x-auto">
      {tabs.map(tab => {
        const isActive = tab.exact ? pathname === tab.href : (pathname?.startsWith(tab.href) || false);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`px-4 py-3 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${
              isActive 
                ? 'border-[#4F46E5] text-[#4F46E5]' 
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {tab.name}
          </Link>
        );
      })}
    </div>
  );
}
