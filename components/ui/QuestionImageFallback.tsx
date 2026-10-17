'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface QuestionImageFallbackProps {
  className?: string;
  message?: string;
  compact?: boolean;
}

export function QuestionImageFallback({
  className = '',
  message,
  compact = false
}: QuestionImageFallbackProps) {
  const { locale } = useLanguage();
  const text = message || (locale === 'vi' ? 'Không tải được ảnh' : 'Unable to load image');

  if (compact) {
    return (
      <div 
        className={`flex items-center gap-1.5 p-2 bg-slate-50/90 rounded-lg border border-dashed border-amber-300/80 text-slate-600 text-xs justify-center max-w-full ${className}`}
        title={text}
      >
        <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
        <span className="font-semibold text-slate-600 truncate">{text}</span>
      </div>
    );
  }

  return (
    <div 
      className={`flex flex-col items-center justify-center p-6 sm:p-8 bg-slate-50/90 border-2 border-dashed border-slate-300/80 rounded-2xl text-slate-500 text-xs sm:text-sm font-medium gap-2.5 my-2 w-full max-w-lg mx-auto ${className}`}
      role="alert"
    >
      <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-2xs">
        <AlertCircle className="w-5 h-5" />
      </div>
      <span className="text-slate-700 font-bold">{text}</span>
    </div>
  );
}

export default QuestionImageFallback;
