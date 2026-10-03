'use client';

import React from 'react';
import { isImageUrl } from '@/lib/utils/image-url';
import { MatchingImageThumbnail } from './MatchingImageThumbnail';

interface MatchingDefinitionCardProps {
  def: string;
  idx: number;
  isSelected: boolean;
  isDragged: boolean;
  isInputDisabled: boolean;
  onSelect: (def: string) => void;
  onDragStart: (def: string, e: React.DragEvent) => void;
  onDragEnd: () => void;
}

export function MatchingDefinitionCard({
  def,
  idx,
  isSelected,
  isDragged,
  isInputDisabled,
  onSelect,
  onDragStart,
  onDragEnd
}: MatchingDefinitionCardProps) {
  const dragStartedRef = React.useRef(false);
  const cleanDef = def?.trim();
  if (!cleanDef) return null;

  const isImage = isImageUrl(cleanDef);

  let defClasses =
    'p-3.5 sm:p-4 rounded-2xl border-2 transition-all select-none cursor-pointer flex flex-col justify-center min-h-[4.5rem] ';

  if (isDragged) {
    defClasses += 'opacity-40 border-accent bg-accent/10 scale-95 ';
  } else if (isSelected) {
    defClasses += 'border-accent bg-accent/15 shadow-md ring-2 ring-accent scale-[1.02] ';
  } else {
    defClasses +=
      'border-primary/20 bg-white hover:border-primary/50 hover:shadow-sm active:scale-[0.99] ';
  }

  return (
    <div
      id={`matching-def-pool-${idx}`}
      draggable={!isInputDisabled}
      onDragStart={(e) => {
        if (isInputDisabled) return;
        dragStartedRef.current = true;
        onDragStart(cleanDef, e);
      }}
      onDragEnd={() => {
        onDragEnd();
        setTimeout(() => {
          dragStartedRef.current = false;
        }, 150);
      }}
      onClick={() => {
        if (isInputDisabled) return;
        if (dragStartedRef.current) {
          dragStartedRef.current = false;
          return;
        }
        onSelect(cleanDef);
      }}
      className={defClasses}
      title={isImage ? cleanDef : undefined}
    >
      {isImage ? (
        <MatchingImageThumbnail src={cleanDef} alt={`Definition image ${idx + 1}`} />
      ) : (
        <div className="text-sm font-semibold text-slate-800 leading-relaxed select-none">
          {cleanDef}
        </div>
      )}
    </div>
  );
}
