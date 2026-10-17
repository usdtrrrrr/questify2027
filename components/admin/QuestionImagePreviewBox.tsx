'use client';

import React, { useState, useEffect } from 'react';
import { resolveImageSrc } from '@/lib/utils/resolveImageSrc';
import { QuestionImageFallback } from '@/components/ui/QuestionImageFallback';

interface QuestionImagePreviewBoxProps {
  src?: string | null;
  className?: string;
}

export function QuestionImagePreviewBox({
  src,
  className = ''
}: QuestionImagePreviewBoxProps) {
  const [hasError, setHasError] = useState(false);
  const resolved = resolveImageSrc(src);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHasError(false);
  }, [src]);

  if (!src || !src.trim()) return null;

  return (
    <div className={`mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row items-center gap-3 ${className}`}>
      {hasError ? (
        <QuestionImageFallback compact className="w-full sm:w-auto" />
      ) : (
        <img
          src={resolved}
          alt="Preview"
          onError={() => setHasError(true)}
          className="max-h-24 max-w-full rounded-lg object-contain border border-slate-200 bg-white p-1"
        />
      )}
      <div className="min-w-0 text-xs text-slate-500 overflow-hidden">
        <span className="font-bold text-slate-700 block truncate" title={resolved}>
          {resolved}
        </span>
        <span className="text-[11px] text-slate-400">
          {src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')
            ? 'Nguồn URL ngoài'
            : 'Ảnh nội bộ (public/images/questions/)'}
        </span>
      </div>
    </div>
  );
}

export default QuestionImagePreviewBox;
