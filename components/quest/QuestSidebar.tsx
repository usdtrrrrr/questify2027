/**
 * @file QuestSidebar.tsx
 * @description Renders the table of contents for the quest/test, allowing users to navigate between questions, see their answered status, and view flagged questions. Uses semantic design tokens.
 */
import React from 'react';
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
  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 bg-ink/40 backdrop-blur-sm z-50 transition-opacity" 
        onClick={onClose}
      />
      <div 
        className="fixed inset-y-0 right-0 w-80 max-w-[90vw] bg-white border-l border-slate-200 shadow-2xl z-50 flex flex-col transform transition-transform duration-300"
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50/50">
          <h2 className="font-bold text-ink text-lg">{t('quests.tableOfContents') || 'Table of Contents'}</h2>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500 hover:text-ink transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-5 gap-3">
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
                  onClick={() => {
                    onSelect(idx);
                    onClose();
                  }}
                  className={`
                    relative w-10 h-10 rounded-xl font-semibold text-sm flex items-center justify-center transition-all
                    ${isCurrent ? 'ring-2 ring-primary border-primary scale-110 shadow-sm z-10' : ''}
                    ${!isCurrent && isAnswered ? 'bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20' : ''}
                    ${!isCurrent && !isAnswered ? 'bg-white border border-slate-200 text-ink hover:bg-slate-50' : ''}
                  `}
                >
                  {idx + 1}
                  {isFlagged && (
                    <div className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-warning flex items-center justify-center shadow-sm border border-white">
                      <Flag className="w-2 h-2 text-white" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          
          <div className="mt-8 pt-6 border-t border-slate-200 flex flex-col gap-3 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-primary/10 border border-primary/20"></div>
              <span className="text-slate-500">{t('quests.answered') || 'Answered'}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-white border border-slate-200"></div>
              <span className="text-slate-500">{t('quests.unanswered') || 'Unanswered'}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-warning flex items-center justify-center">
                <Flag className="w-2.5 h-2.5 text-white" />
              </div>
              <span className="text-slate-500">{t('quests.flagged') || 'Flagged for review'}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
