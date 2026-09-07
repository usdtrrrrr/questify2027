'use client';

import { useState, useEffect, useSyncExternalStore } from 'react';
import { OrderingQuestion } from '@/lib/types';
import { GripVertical, Check, X } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface OrderingEvaluation {
  correct: boolean;
  correctAnswer: unknown;
  explanation?: string;
}

interface OrderingInputProps {
  question: OrderingQuestion;
  value: unknown;
  onChange: (val: string[]) => void;
  evaluation?: OrderingEvaluation | null;
  disabled?: boolean;
}

export function OrderingInput({
  question,
  value,
  onChange,
  evaluation,
  disabled
}: OrderingInputProps) {
  const { t } = useLanguage();
  const isTouch = useSyncExternalStore(
    () => () => {},
    () => typeof window !== 'undefined' && ('ontouchstart' in window || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)),
    () => false
  );
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const isEvaluated = Boolean(evaluation);
  const isInputDisabled = disabled || isEvaluated;

  const correctOrder = isEvaluated && Array.isArray(evaluation?.correctAnswer)
    ? evaluation!.correctAnswer
    : [];

  const items = Array.isArray(value) && value.length === question.options.length 
    ? (value as string[]) 
    : (question.options || []);

  useEffect(() => {
    if (!value || (Array.isArray(value) && value.length === 0)) {
      onChange(question.options || []);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id]);

  const moveItem = (fromIdx: number, toIdx: number) => {
    if (isInputDisabled) return;
    const newItems = [...items];
    const [moved] = newItems.splice(fromIdx, 1);
    newItems.splice(toIdx, 0, moved);
    onChange(newItems);
  };

  const handleItemClick = (idx: number) => {
    if (isInputDisabled || !isTouch) return;
    if (selectedIdx === null) {
      setSelectedIdx(idx);
    } else {
      if (selectedIdx !== idx) {
         moveItem(selectedIdx, idx);
      }
      setSelectedIdx(null);
    }
  };

  return (
    <div 
      className="flex flex-col gap-4 w-full select-none" 
      style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
      id={`ordering-container-${question.id}`}
    >
      <div className="text-sm font-bold text-[#6366F1] uppercase tracking-wider select-none">
        {isEvaluated
          ? t('questions.orderingEvaluated')
          : isTouch 
          ? t('questions.orderingTouchHelp')
          : t('questions.orderingDragHelp')}
      </div>
      <div className="flex flex-col gap-3 select-none">
        {items.map((item, idx) => {
          const isDragged = !isInputDisabled && draggedIdx === idx;
          const isDragOver = !isInputDisabled && dragOverIdx === idx;
          const isSelected = !isInputDisabled && selectedIdx === idx;

          const isItemCorrect = isEvaluated && 
            correctOrder[idx] !== undefined && 
            String(correctOrder[idx]).trim() === String(item).trim();

          let itemClasses = "flex items-center justify-between gap-3 p-4 rounded-xl border-2 transition-all select-none ";
          let numberChipClasses = "w-7 h-7 rounded-lg text-xs font-black flex items-center justify-center shrink-0 transition-colors ";

          if (isEvaluated) {
            if (isItemCorrect) {
              itemClasses += "border-emerald-500 bg-emerald-50/90 text-emerald-950 ring-2 ring-emerald-400/50 shadow-sm";
              numberChipClasses += "bg-emerald-600 text-white";
            } else {
              itemClasses += "border-rose-500 bg-rose-50/90 text-rose-950 ring-2 ring-rose-400/50 shadow-sm";
              numberChipClasses += "bg-rose-600 text-white";
            }
          } else {
            numberChipClasses += "bg-indigo-100 text-indigo-700";
            if (isDragged) {
              itemClasses += "opacity-50 border-[#FCD34D] bg-[#FEF3C7]";
            } else if (isSelected) {
              itemClasses += "border-[#FCD34D] bg-[#FEF3C7] shadow-md ring-2 ring-[#F59E0B]";
            } else if (isDragOver) {
              itemClasses += "border-[#A5B4FC] bg-[#EEF2FF] border-dashed ring-2 ring-[#818CF8]";
            } else if (!isTouch) {
              itemClasses += "border-[#C7D2FE] bg-white cursor-grab active:cursor-grabbing hover:border-[#818CF8] hover:shadow-sm";
            } else {
              itemClasses += "border-[#C7D2FE] bg-white cursor-pointer hover:border-[#818CF8]";
            }
          }

          return (
            <div
              key={item}
              id={`ordering-item-${question.id}-${idx}`}
              draggable={!isInputDisabled && !isTouch}
              onDragStart={isInputDisabled || isTouch ? undefined : (e) => {
                e.dataTransfer.effectAllowed = 'move';
                setDraggedIdx(idx);
              }}
              onDragEnter={isInputDisabled || isTouch ? undefined : (e) => {
                e.preventDefault();
                setDragOverIdx(idx);
              }}
              onDragOver={isInputDisabled || isTouch ? undefined : (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
              }}
              onDragLeave={isInputDisabled || isTouch ? undefined : () => {
                if (dragOverIdx === idx) setDragOverIdx(null);
              }}
              onDrop={isInputDisabled || isTouch ? undefined : (e) => {
                e.preventDefault();
                if (draggedIdx !== null && draggedIdx !== idx) {
                  moveItem(draggedIdx, idx);
                }
                setDraggedIdx(null);
                setDragOverIdx(null);
              }}
              onDragEnd={isInputDisabled || isTouch ? undefined : () => {
                setDraggedIdx(null);
                setDragOverIdx(null);
              }}
              onClick={() => handleItemClick(idx)}
              className={itemClasses}
            >
              <div className="flex items-center gap-3.5 min-w-0 flex-1 select-none">
                {!isEvaluated ? (
                  <GripVertical className="text-[#94A3B8] w-5 h-5 shrink-0 select-none" />
                ) : isItemCorrect ? (
                  <Check className="w-5 h-5 shrink-0 stroke-[3] text-emerald-600" />
                ) : (
                  <X className="w-5 h-5 shrink-0 stroke-[3] text-rose-600" />
                )}
                
                <div className={numberChipClasses}>
                  {idx + 1}
                </div>

                <span className={`font-semibold text-sm leading-relaxed select-none ${
                  isEvaluated 
                    ? isItemCorrect ? 'text-emerald-950 font-bold' : 'text-rose-950 font-bold'
                    : 'text-[#1E1B4B]'
                }`}>
                  {item}
                </span>
              </div>

              {isEvaluated && (
                <div className="shrink-0 flex items-center">
                  {isItemCorrect ? (
                    <span className="px-2.5 py-1 bg-emerald-600 text-white text-[11px] font-black rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1">
                      <Check className="w-3 h-3 stroke-[3]" /> {t('questions.correctPos')}
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 bg-rose-600 text-white text-[11px] font-black rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1">
                      <X className="w-3 h-3 stroke-[3]" /> {t('questions.wrongPos')}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
