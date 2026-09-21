'use client';

import React from 'react';
import { KeyRound, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface EditUserPasswordSectionProps {
  password: string;
  setPassword: (val: string) => void;
  showPassword: boolean;
  setShowPassword: (val: boolean) => void;
  onGeneratePassword: () => void;
}

export function EditUserPasswordSection({
  password,
  setPassword,
  showPassword,
  setShowPassword,
  onGeneratePassword
}: EditUserPasswordSectionProps) {
  const { t } = useLanguage();

  return (
    <div className="p-3.5 rounded-xl border border-indigo-100 bg-indigo-50/40 space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
          <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
          <span>{t('admin.resetPasswordSection')}</span>
        </label>
        <button
          type="button"
          onClick={onGeneratePassword}
          className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          <span>{t('admin.generatePassword')}</span>
        </button>
      </div>
      <div className="relative">
        <input
          type={showPassword ? 'text' : 'password'}
          placeholder={t('admin.resetPasswordPlaceholder')}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-3.5 py-2 pr-10 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all bg-white"
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 cursor-pointer"
        >
          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      <p className="text-[11px] text-gray-500">
        {t('admin.resetPasswordHelp')}
      </p>
    </div>
  );
}
