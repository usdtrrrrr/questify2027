'use client';

import { Database } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function AdminSystemHealthCard() {
  const { t } = useLanguage();

  return (
    <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
      <div className="flex items-center gap-2 mb-3">
        <Database className="w-4 h-4 text-emerald-600" />
        <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">{t('admin.systemStorageStatus')}</h3>
      </div>
      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between py-1.5 border-b border-gray-100">
          <span className="text-gray-500">{t('admin.databaseEngine')}</span>
          <span className="font-bold text-emerald-700 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            {t('admin.mongoConnected')}
          </span>
        </div>
        <div className="flex items-center justify-between py-1.5 border-b border-gray-100">
          <span className="text-gray-500">{t('admin.gradingEngine')}</span>
          <span className="font-bold text-gray-800">{t('admin.autoEvaluationActive')}</span>
        </div>
        <div className="flex items-center justify-between py-1.5">
          <span className="text-gray-500">{t('admin.accessControl')}</span>
          <span className="font-bold text-indigo-600">{t('admin.strictRbacEnabled')}</span>
        </div>
      </div>
    </div>
  );
}
