'use client';

import { UserCheck, GraduationCap, Shield } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface UserMetricBarProps {
  totalCount: number;
  selectedRole: string;
  onSelectRole: (role: string) => void;
}

export function UserMetricBar({ totalCount, selectedRole, onSelectRole }: UserMetricBarProps) {
  const { t } = useLanguage();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div
        onClick={() => onSelectRole('all')}
        className={`p-5 bg-white rounded-2xl border transition-all cursor-pointer shadow-xs hover:border-indigo-300 ${
          selectedRole === 'all' ? 'border-[#4F46E5] ring-2 ring-indigo-100' : 'border-gray-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('admin.allAccounts')}</span>
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <UserCheck className="w-4 h-4" />
          </div>
        </div>
        <p className="text-2xl font-black text-[#1E1B4B] mt-2">{totalCount}</p>
        <p className="text-xs text-gray-400 mt-0.5">{t('admin.matchingCurrentFilters')}</p>
      </div>

      <div
        onClick={() => onSelectRole('educator')}
        className={`p-5 bg-white rounded-2xl border transition-all cursor-pointer shadow-xs hover:border-amber-300 ${
          selectedRole === 'educator' ? 'border-amber-500 ring-2 ring-amber-100' : 'border-gray-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">{t('admin.educators')}</span>
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <GraduationCap className="w-4 h-4" />
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-2 font-medium">{t('admin.educatorsCardDesc')}</p>
        <span className="text-xs font-bold text-amber-600 hover:underline mt-1 inline-block">{t('admin.filterEducators')}</span>
      </div>

      <div
        onClick={() => onSelectRole('admin')}
        className={`p-5 bg-white rounded-2xl border transition-all cursor-pointer shadow-xs hover:border-purple-300 ${
          selectedRole === 'admin' ? 'border-purple-600 ring-2 ring-purple-100' : 'border-gray-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-purple-700 uppercase tracking-wider">{t('admin.admins')}</span>
          <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-2 font-medium">{t('admin.adminsCardDesc')}</p>
        <span className="text-xs font-bold text-purple-600 hover:underline mt-1 inline-block">{t('admin.filterAdmins')}</span>
      </div>
    </div>
  );
}
