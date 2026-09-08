'use client';

import { useState, useEffect, useSyncExternalStore } from 'react';
import { OrderingQuestion } from '@/lib/types';
import { GripVertical, Check, X } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { motion } from 'motion/react';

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
    if (isInputDisabled || fromIdx === toIdx) return;
    const newItems = [...items];
    const [moved] = newItems.splice(fromIdx, 1);
    newItems.splice(toIdx, 0, moved);
    onChange(newItems);
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, idx: number) => {
    if (isInputDisabled || isTouch) return;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(idx));
    setDraggedIdx(idx);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>, targetIdx: number) => {
    if (isInputDisabled || isTouch || draggedIdx === null || draggedIdx === targetIdx) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    const rect = e.currentTarget.getBoundingClientRect();
    const midpointY = rect.top + rect.height / 2;
    const clientY = e.clientY;

    // Real-time live reordering as the dragged item crosses another item's midpoint
    if (draggedIdx < targetIdx && clientY > midpointY) {
      moveItem(draggedIdx, targetIdx);
      setDraggedIdx(targetIdx);
    } else if (draggedIdx > targetIdx && clientY < midpointY) {
      moveItem(draggedIdx, targetIdx);
      setDraggedIdx(targetIdx);
    }
  };

  const handleDragEnd = () => {
    setDraggedIdx(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDraggedIdx(null);
  };

  // Mobile tap-to-swap fallback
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
      <div className="flex flex-col gap-3 select-none relative">
        {items.map((item, idx) => {
          const isDragged = !isInputDisabled && draggedIdx === idx;
          const isSelected = !isInputDisabled && selectedIdx === idx;

          const isItemCorrect = isEvaluated && 
            correctOrder[idx] !== undefined && 
            String(correctOrder[idx]).trim() === String(item).trim();

          let itemClasses = "flex items-center justify-between gap-3 p-4 rounded-xl border-2 select-none transform-gpu ";
          let numberChipClasses = "w-7 h-7 rounded-lg text-xs font-black flex items-center justify-center shrink-0 transition-colors duration-200 ";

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
              itemClasses += "opacity-60 border-[#6366F1] bg-[#EEF2FF] shadow-lg ring-2 ring-[#818CF8] scale-[1.01] z-20 cursor-grabbing";
            } else if (isSelected) {
              itemClasses += "border-[#FCD34D] bg-[#FEF3C7] shadow-md ring-2 ring-[#F59E0B]";
            } else if (!isTouch) {
              itemClasses += "border-[#C7D2FE] bg-white cursor-grab active:cursor-grabbing hover:border-[#818CF8] hover:shadow-sm";
            } else {
              itemClasses += "border-[#C7D2FE] bg-white cursor-pointer hover:border-[#818CF8]";
            }
          }

          return (
            <motion.div
              layout
              transition={{
                type: 'spring',
                stiffness: 400,
                damping: 30,
                mass: 0.6
              }}
              key={item}
              id={`ordering-item-${question.id}-${idx}`}
              draggable={!isInputDisabled && !isTouch}
              onDragStart={(e) => handleDragStart(e as unknown as React.DragEvent<HTMLDivElement>, idx)}
              onDragOver={(e) => handleDragOver(e as unknown as React.DragEvent<HTMLDivElement>, idx)}
              onDragEnd={handleDragEnd}
              onDrop={handleDrop as unknown as React.DragEventHandler<HTMLDivElement>}
              onClick={() => handleItemClick(idx)}
              className={itemClasses}
            >
              <div className="flex items-center gap-3.5 min-w-0 flex-1 select-none">
                {!isEvaluated ? (
                  <GripVertical className="text-[#94A3B8] w-5 h-5 shrink-0 select-none" />
                ) : isItemCorrect ? (
                  <Check className="w-5 h-5 stroke-[3] text-emerald-600 shrink-0 select-none" />
                ) : (
                  <X className="w-5 h-5 stroke-[3] text-rose-600 shrink-0 select-none" />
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
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
