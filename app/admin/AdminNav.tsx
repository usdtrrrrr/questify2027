'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function AdminNav() {
  const pathname = usePathname();
  const tabs = [
    { name: 'Overview', href: '/admin', exact: true },
    { name: 'Users', href: '/admin/users' },
    { name: 'Tests', href: '/admin/tests' },
    { name: 'Questions', href: '/admin/questions' },
    { name: 'Results', href: '/admin/results' },
    { name: 'Site Settings', href: '/admin/settings' },
  ];

  return (
    <div className="flex space-x-1 border-b border-gray-200 mb-8 overflow-x-auto">
      {tabs.map(tab => {
        const isActive = tab.exact ? pathname === tab.href : (pathname?.startsWith(tab.href) || false);
        return (
          <Link
            key={tab.name}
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
