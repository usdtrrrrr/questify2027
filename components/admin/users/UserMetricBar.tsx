'use client';

import { useLanguage } from '@/lib/i18n/LanguageContext';

interface UserMetricBarProps {
  totalCount: number;
  selectedRole: string;
  onSelectRole: (role: string) => void;
}

export function UserMetricBar({ totalCount, selectedRole, onSelectRole }: UserMetricBarProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs p-4 sm:px-6 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      {/* Left: Highlighted All Accounts count */}
      <button
        type="button"
        onClick={() => onSelectRole('all')}
        className={`flex items-baseline gap-2.5 text-left transition-all cursor-pointer rounded-xl py-1 px-1.5 -ml-1.5 ${
          selectedRole === 'all'
            ? 'text-indigo-600'
            : 'text-slate-900 hover:text-indigo-600'
        }`}
        title="Show all accounts"
      >
        <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
          {t('admin.allAccounts')}:
        </span>
        <span className="text-2xl font-black text-[#1E1B4B]">
          {totalCount}
        </span>
        {selectedRole === 'all' && (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
            All
          </span>
        )}
      </button>

      {/* Right: Compact text links for Educators and Admins filter */}
      <div className="flex flex-wrap items-center gap-3 sm:gap-4 border-t sm:border-t-0 pt-2.5 sm:pt-0 border-gray-100">
        <button
          type="button"
          onClick={() => onSelectRole('educator')}
          className={`text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
            selectedRole === 'educator'
              ? 'bg-amber-50 text-amber-800 border-amber-300 ring-2 ring-amber-100'
              : 'text-gray-600 border-gray-200 hover:border-amber-300 hover:text-amber-700 hover:bg-amber-50/40'
          }`}
        >
          <span className="font-semibold text-gray-500">{t('admin.educators')}:</span>
          <span className="text-amber-700 hover:underline">{t('admin.filterEducators')}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectRole('admin')}
          className={`text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
            selectedRole === 'admin'
              ? 'bg-purple-50 text-purple-800 border-purple-300 ring-2 ring-purple-100'
              : 'text-gray-600 border-gray-200 hover:border-purple-300 hover:text-purple-700 hover:bg-purple-50/40'
          }`}
        >
          <span className="font-semibold text-gray-500">{t('admin.admins')}:</span>
          <span className="text-purple-700 hover:underline">{t('admin.filterAdmins')}</span>
        </button>
      </div>
    </div>
  );
}

