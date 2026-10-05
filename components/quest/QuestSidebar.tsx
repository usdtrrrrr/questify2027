// components/quest/QuestSidebar.tsx — Smooth slide-in table of contents navigator with backdrop fade
'use client';

import React, { useEffect } from 'react';
import { X, Flag } from 'lucide-react';
import { Question } from '@/lib/types';

export interface QuestSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  questions: Question[];
  currentIndex: number;
  answers: Record<string, any>;
  flagged: Record<string, boolean>;
  onSelect: (index: number) => void;
  t: (key: string) => string;
}

export function QuestSidebar({
  isOpen,
  onClose,
  questions,
  currentIndex,
  answers,
  flagged,
  onSelect,
  t
}: QuestSidebarProps) {
  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      {/* Smooth fading backdrop */}
      <div
        id="quest-sidebar-backdrop"
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Smooth sliding drawer (slide-in from right with ease-out, 250ms) */}
      <div
        id="quest-sidebar-drawer"
        className="fixed inset-y-0 right-0 w-84 max-w-[90vw] bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl z-50 flex flex-col animate-in slide-in-from-right duration-250 ease-out"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80">
          <h2 className="font-bold text-slate-900 dark:text-slate-100 text-base sm:text-lg">
            {t('quests.tableOfContents') || 'Danh sách câu hỏi'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            id="close-sidebar-btn"
            className="p-2 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
            title="Đóng (ESC)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="grid grid-cols-5 gap-2.5">
            {questions.map((q, idx) => {
              const isCurrent = currentIndex === idx;
              const isFlagged = flagged[q.id];

              // Check if answered
              const val = answers[q.id];
              let isAnswered = false;
              if (val !== undefined && val !== null) {
                if (typeof val === 'string') {
                  isAnswered = val.trim() !== '';
                } else if (Array.isArray(val)) {
                  isAnswered = val.length > 0;
                } else {
                  isAnswered = true;
                }
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    onSelect(idx);
                    onClose();
                  }}
                  id={`sidebar-question-btn-${idx + 1}`}
                  className={`relative w-10 h-10 rounded-xl font-bold text-sm flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 ${
                    isCurrent
                      ? 'ring-2 ring-[#4F46E5] bg-[#4F46E5] text-white border-transparent scale-105 shadow-md shadow-indigo-500/25 z-10'
                      : isAnswered
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-[#4F46E5] dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100'
                      : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/80 shadow-2xs'
                  }`}
                >
                  {idx + 1}
                  {isFlagged && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 flex items-center justify-center shadow-xs border border-white">
                      <Flag className="w-2.5 h-2.5 text-white" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-8 pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2.5 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-md bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800"></div>
              <span className="text-slate-500 font-medium">{t('quests.answered') || 'Đã trả lời'}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"></div>
              <span className="text-slate-500 font-medium">{t('quests.unanswered') || 'Chưa trả lời'}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-amber-500 flex items-center justify-center">
                <Flag className="w-2.5 h-2.5 text-white" />
              </div>
              <span className="text-slate-500 font-medium">{t('quests.flagged') || 'Đã đánh dấu'}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
