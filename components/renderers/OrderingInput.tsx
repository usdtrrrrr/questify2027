'use client';

import { useState, useEffect } from 'react';
import { OrderingQuestion } from '@/lib/types';
import { GripVertical } from 'lucide-react';

interface OrderingInputProps {
  question: OrderingQuestion;
  value: unknown;
  onChange: (val: string[]) => void;
}

export function OrderingInput({ question, value, onChange }: OrderingInputProps) {
  const [isTouch, setIsTouch] = useState(false);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    const hasTouch = 
      (typeof window !== 'undefined' && 'ontouchstart' in window) ||
      (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    setIsTouch(!!hasTouch);
  }, []);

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
    const newItems = [...items];
    const [moved] = newItems.splice(fromIdx, 1);
    newItems.splice(toIdx, 0, moved);
    onChange(newItems);
  };

  const handleItemClick = (idx: number) => {
    if (!isTouch) return;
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
    <div className="flex flex-col gap-4 w-full select-none" style={{ WebkitUserSelect: 'none', userSelect: 'none' }}>
      <div className="text-sm font-bold text-[#6366F1] uppercase tracking-wider select-none">
        {isTouch 
          ? "Tap an item, then tap its new position to move it" 
          : "Drag and drop items to reorder them"}
      </div>
      <div className="flex flex-col gap-3 select-none">
        {items.map((item, idx) => {
          const isDragged = draggedIdx === idx;
          const isDragOver = dragOverIdx === idx;
          const isSelected = selectedIdx === idx;

          let itemClasses = "flex items-center gap-3 p-4 rounded-xl border-2 transition-all select-none ";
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

          return (
            <div
              key={item}
              draggable={!isTouch}
              onDragStart={isTouch ? undefined : (e) => {
                e.dataTransfer.effectAllowed = 'move';
                setDraggedIdx(idx);
              }}
              onDragEnter={isTouch ? undefined : (e) => {
                e.preventDefault();
                setDragOverIdx(idx);
              }}
              onDragOver={isTouch ? undefined : (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
              }}
              onDragLeave={isTouch ? undefined : () => {
                if (dragOverIdx === idx) setDragOverIdx(null);
              }}
              onDrop={isTouch ? undefined : (e) => {
                e.preventDefault();
                if (draggedIdx !== null && draggedIdx !== idx) {
                  moveItem(draggedIdx, idx);
                }
                setDraggedIdx(null);
                setDragOverIdx(null);
              }}
              onDragEnd={isTouch ? undefined : () => {
                setDraggedIdx(null);
                setDragOverIdx(null);
              }}
              onClick={() => handleItemClick(idx)}
              className={itemClasses}
            >
              <GripVertical className="text-[#94A3B8] w-5 h-5 shrink-0 select-none" />
              <span className="font-semibold text-sm text-[#1E1B4B] leading-relaxed select-none">
                {item}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
