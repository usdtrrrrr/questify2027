'use client';

import React, { useState } from 'react';
import { ImageIcon } from 'lucide-react';
import { resolveImageSrc } from '@/lib/utils/resolveImageSrc';
import { QuestionImageFallback } from '@/components/ui/QuestionImageFallback';

interface MatchingImageThumbnailProps {
  src: string;
  alt?: string;
  className?: string;
}

export function MatchingImageThumbnail({
  src,
  alt = 'Matching definition image',
  className = ''
}: MatchingImageThumbnailProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const resolvedSrc = resolveImageSrc(src);

  if (hasError) {
    return (
      <QuestionImageFallback compact className={`w-full min-h-[4.5rem] ${className}`} />
    );
  }

  return (
    <div
      className={`relative w-full flex items-center justify-center p-1.5 sm:p-2 rounded-xl bg-slate-50/80 border border-slate-200/80 overflow-hidden min-h-[4.5rem] max-h-28 transition-all ${className}`}
    >
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100/60 animate-pulse">
          <ImageIcon className="w-5 h-5 text-slate-400" />
        </div>
      )}
      <img
        src={resolvedSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setIsLoading(false);
          setHasError(true);
        }}
        className={`max-h-24 max-w-full object-contain rounded-lg transition-opacity duration-200 pointer-events-none ${
          isLoading ? 'opacity-0' : 'opacity-100'
        }`}
      />
    </div>
  );
}
