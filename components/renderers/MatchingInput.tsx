'use client';

import { useState, useSyncExternalStore } from 'react';
import { X, Check } from 'lucide-react';
import { MatchingQuestion } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface MatchingEvaluation {
  correct: boolean;
  correctAnswer: unknown;
  explanation?: string;
}

interface MatchingInputProps {
  question: MatchingQuestion;
  value: unknown;
  onChange: (val: string[]) => void;
  evaluation?: MatchingEvaluation | null;
  disabled?: boolean;
}

export function MatchingInput({
  question,
  value,
  onChange,
  evaluation,
  disabled
}: MatchingInputProps) {
  const { t } = useLanguage();
  const isTouch = useSyncExternalStore(
    () => () => {},
    () => typeof window !== 'undefined' && ('ontouchstart' in window || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)),
    () => false
  );
  const [selectedDef, setSelectedDef] = useState<string | null>(null);
  const [draggedDef, setDraggedDef] = useState<string | null>(null);
  const [dragOverTerm, setDragOverTerm] = useState<string | null>(null);

  const isEvaluated = Boolean(evaluation);
  const isInputDisabled = disabled || isEvaluated;

  const terms = question.terms || [];
  const shuffledDefs = question.shuffledDefinitions || [];

  const currentPairs: string[] = Array.isArray(value) ? (value as string[]) : [];
  const termToDef = new Map<string, string>();
  const defToTerm = new Map<string, string>();

  currentPairs.forEach((pair) => {
    const [tStr, ...rest] = pair.split('|');
    const d = rest.join('|');
    if (tStr && d) {
      termToDef.set(tStr.trim(), d.trim());
      defToTerm.set(d.trim(), tStr.trim());
    }
  });

  // Prepare normalized correct answer set for matching pairs
  const correctPairsSet = new Set<string>();
  if (isEvaluated && Array.isArray(evaluation?.correctAnswer)) {
    evaluation!.correctAnswer.forEach((p: any) => {
      if (typeof p === 'string') {
        const [tStr, ...rest] = p.split('|');
        const d = rest.join('|');
        if (tStr && d) {
          correctPairsSet.add(`${tStr.trim()}|${d.trim()}`);
        }
      }
    });
  }

  const pairMatch = (term: string, def: string) => {
    if (isInputDisabled) return;
    const filtered = currentPairs.filter((p) => {
      const [tStr, ...rest] = p.split('|');
      const d = rest.join('|');
      return tStr.trim() !== term.trim() && d.trim() !== def.trim();
    });
    onChange([...filtered, `${term}|${def}`]);
  };

  const handleUnpairTerm = (term: string, e?: React.MouseEvent) => {
    if (isInputDisabled) return;
    if (e) e.stopPropagation();
    const filtered = currentPairs.filter((p) => {
      const [tStr] = p.split('|');
      return tStr.trim() !== term.trim();
    });
    onChange(filtered);
  };

  const handleDefClick = (def: string) => {
    if (isInputDisabled || !isTouch) return;
    if (defToTerm.has(def)) return; // Already used
    if (selectedDef === def) {
      setSelectedDef(null);
    } else {
      setSelectedDef(def);
    }
  };

  const handleTermSlotClick = (term: string) => {
    if (isInputDisabled || !isTouch || !selectedDef) return;
    pairMatch(term, selectedDef);
    setSelectedDef(null);
  };

  return (
    <div 
      className="flex flex-col gap-6 w-full select-none" 
      style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
      id={`matching-container-${question.id}`}
    >
      <div className="text-sm font-bold text-[#6366F1] uppercase tracking-wider select-none">
        {isEvaluated 
          ? t('questions.matchingEvaluated')
          : isTouch 
          ? t('questions.matchingTouchHelp')
          : t('questions.matchingDragHelp')}
      </div>

      <div className="flex flex-col md:flex-row gap-6 lg:gap-8 select-none">
        
        {/* LEFT COLUMN: TERMS WITH EMBEDDED DROP ZONES */}
        <div className="flex flex-col gap-4 w-full md:w-1/2 shrink-0 select-none">
          <div className="text-xs font-black text-[#1E1B4B] uppercase tracking-wider px-1 select-none">
            {t('questions.termsAndDropZones')}
          </div>
          {terms.map((term, idx) => {
            const isDragOver = !isInputDisabled && dragOverTerm === term;
            const pairedDef = termToDef.get(term);
            
            let isPairCorrect = false;
            let isPairWrong = false;

            if (isEvaluated && pairedDef) {
              const pairKey = `${term.trim()}|${pairedDef.trim()}`;
              if (correctPairsSet.has(pairKey)) {
                isPairCorrect = true;
              } else {
                isPairWrong = true;
              }
            }

            let dropZoneClasses = "mt-3 p-4 rounded-xl border-2 transition-all flex items-center min-h-[4.5rem] select-none ";
            if (isEvaluated) {
              if (isPairCorrect) {
                dropZoneClasses += "border-emerald-500 bg-emerald-50/90 text-emerald-950 ring-2 ring-emerald-400/50 shadow-sm";
              } else if (isPairWrong) {
                dropZoneClasses += "border-rose-500 bg-rose-50/90 text-rose-950 ring-2 ring-rose-400/50 shadow-sm";
              } else {
                dropZoneClasses += "border-slate-200 bg-slate-50/60 text-slate-400 border-dashed opacity-60";
              }
            } else {
              if (isDragOver) {
                dropZoneClasses += "border-[#FCD34D] bg-[#FEF3C7] border-dashed ring-2 ring-[#F59E0B]";
              } else if (pairedDef) {
                dropZoneClasses += "border-[#4F46E5] bg-[#EEF2FF] border-solid shadow-sm";
              } else if (isTouch && selectedDef) {
                dropZoneClasses += "border-[#A5B4FC] bg-[#F5F8FF] border-dashed hover:bg-[#EEF2FF] cursor-pointer";
              } else {
                dropZoneClasses += "border-[#E2E8F0] bg-[#F8FAFC] border-dashed text-[#94A3B8]";
              }
            }

            return (
              <div 
                key={idx} 
                id={`matching-term-card-${question.id}-${idx}`}
                className={`p-4 rounded-2xl border-2 transition-all shadow-sm flex flex-col select-none ${
                  isEvaluated 
                    ? isPairCorrect
                      ? 'border-emerald-200 bg-white'
                      : isPairWrong
                      ? 'border-rose-200 bg-white'
                      : 'border-slate-200 bg-slate-50/40 opacity-70'
                    : 'border-[#E0E7FF] bg-white'
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <div className="font-bold text-[#1E1B4B] text-base leading-snug select-none">
                    {term}
                  </div>
                  {isEvaluated && (
                    <div>
                      {isPairCorrect && (
                        <span className="px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-black rounded uppercase tracking-wider flex items-center gap-1 shadow-sm">
                          <Check className="w-3 h-3 stroke-[3]" /> {t('questions.correct')}
                        </span>
                      )}
                      {isPairWrong && (
                        <span className="px-2 py-0.5 bg-rose-600 text-white text-[10px] font-black rounded uppercase tracking-wider flex items-center gap-1 shadow-sm">
                          <X className="w-3 h-3 stroke-[3]" /> {t('questions.incorrect')}
                        </span>
                      )}
                      {!pairedDef && (
                        <span className="px-2 py-0.5 bg-slate-200 text-slate-600 text-[10px] font-bold rounded uppercase tracking-wider">
                          {t('questions.unpaired')}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                
                {/* Embedded Drop Zone */}
                <div
                  onDragOver={isInputDisabled || isTouch ? undefined : (e) => {
                    e.preventDefault();
                    setDragOverTerm(term);
                  }}
                  onDragLeave={isInputDisabled || isTouch ? undefined : () => {
                    setDragOverTerm(null);
                  }}
                  onDrop={isInputDisabled || isTouch ? undefined : (e) => {
                    e.preventDefault();
                    const droppedDef = e.dataTransfer.getData('text/plain');
                    if (droppedDef) {
                      pairMatch(term, droppedDef);
                    }
                    setDragOverTerm(null);
                  }}
                  onClick={() => !isInputDisabled && handleTermSlotClick(term)}
                  className={dropZoneClasses}
                >
                  {pairedDef ? (
                    <div className="flex items-center justify-between w-full gap-3">
                      <span className={`font-bold text-sm leading-relaxed ${
                        isEvaluated
                          ? isPairCorrect
                            ? 'text-emerald-950'
                            : isPairWrong
                            ? 'text-rose-950'
                            : 'text-[#312E81]'
                          : 'text-[#312E81]'
                      }`}>
                        {pairedDef}
                      </span>
                      {!isInputDisabled && (
                        <button
                          type="button"
                          onClick={(e) => handleUnpairTerm(term, e)}
                          className="p-1.5 hover:bg-[#C7D2FE] rounded-lg text-[#4F46E5] transition-colors shrink-0"
                          title={t('questions.unpair')}
                        >
                          <X className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="w-full text-center text-xs font-bold uppercase tracking-wider opacity-60 pointer-events-none">
                      {isEvaluated 
                        ? t('questions.noDefAssigned')
                        : isTouch && selectedDef 
                        ? t('questions.tapToPlace')
                        : t('questions.dropHere')}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* RIGHT COLUMN: DEFINITIONS POOL */}
        <div className="flex flex-col gap-3 w-full md:w-1/2 select-none">
          <div className="text-xs font-black text-[#1E1B4B] uppercase tracking-wider px-1 select-none">
            {isEvaluated ? t('questions.definitionsPool') : t('questions.unallocatedDefs')}
          </div>
          
          <div className="p-4 sm:p-5 rounded-2xl border-2 border-[#E2E8F0] bg-[#F8FAFC] flex flex-col gap-3 min-h-[20rem] select-none">
            {shuffledDefs.map((def, idx) => {
              const isUsed = defToTerm.has(def);
              const isSelected = !isInputDisabled && selectedDef === def;
              const isDragged = !isInputDisabled && draggedDef === def;
              
              let defClasses = "p-4 rounded-xl border-2 transition-all select-none ";
              if (isEvaluated) {
                defClasses += "border-[#CBD5E1] bg-white opacity-60";
              } else if (isUsed) {
                defClasses += "border-[#CBD5E1] bg-[#F1F5F9] opacity-50 grayscale";
              } else if (isDragged) {
                defClasses += "opacity-50 border-[#FCD34D] bg-[#FEF3C7]";
              } else if (isSelected) {
                defClasses += "border-[#FCD34D] bg-[#FEF3C7] shadow-md ring-2 ring-[#F59E0B]";
              } else if (!isTouch) {
                defClasses += "border-[#C7D2FE] bg-white cursor-grab active:cursor-grabbing hover:border-[#818CF8] hover:shadow-sm";
              } else {
                defClasses += "border-[#C7D2FE] bg-white cursor-pointer hover:border-[#818CF8]";
              }

              return (
                <div
                  key={idx}
                  draggable={!isInputDisabled && !isTouch && !isUsed}
                  onDragStart={isInputDisabled || isTouch || isUsed ? undefined : (e) => {
                    e.dataTransfer.setData('text/plain', def);
                    setDraggedDef(def);
                  }}
                  onDragEnd={isInputDisabled || isTouch || isUsed ? undefined : () => setDraggedDef(null)}
                  onClick={() => !isInputDisabled && handleDefClick(def)}
                  className={defClasses}
                >
                  <div className={`text-sm leading-relaxed select-none ${
                    isUsed ? 'text-[#64748B] font-medium' : 'text-[#1E1B4B] font-semibold'
                  }`}>
                    {def}
                  </div>
                </div>
              );
            })}
            
            {shuffledDefs.every(def => defToTerm.has(def)) && (
              <div className="my-auto py-8 text-center text-[#64748B] font-medium text-sm">
                {t('questions.allDefsPlaced')}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
