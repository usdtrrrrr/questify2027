'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { MatchingQuestion } from '@/lib/types';

interface MatchingInputProps {
  question: MatchingQuestion;
  value: unknown;
  onChange: (val: string[]) => void;
}

export function MatchingInput({ question, value, onChange }: MatchingInputProps) {
  const [isTouch, setIsTouch] = useState(false);
  const [selectedDef, setSelectedDef] = useState<string | null>(null);
  const [draggedDef, setDraggedDef] = useState<string | null>(null);
  const [dragOverTerm, setDragOverTerm] = useState<string | null>(null);

  useEffect(() => {
    // Detect touch support on mount
    const hasTouch = 
      (typeof window !== 'undefined' && 'ontouchstart' in window) ||
      (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    setIsTouch(!!hasTouch);
  }, []);

  const terms = question.terms || [];
  const shuffledDefs = question.shuffledDefinitions || [];

  const currentPairs: string[] = Array.isArray(value) ? (value as string[]) : [];
  const termToDef = new Map<string, string>();
  const defToTerm = new Map<string, string>();

  currentPairs.forEach((pair) => {
    const [t, ...rest] = pair.split('|');
    const d = rest.join('|');
    if (t && d) {
      termToDef.set(t.trim(), d.trim());
      defToTerm.set(d.trim(), t.trim());
    }
  });

  const pairMatch = (term: string, def: string) => {
    const filtered = currentPairs.filter((p) => {
      const [t, ...rest] = p.split('|');
      const d = rest.join('|');
      return t.trim() !== term.trim() && d.trim() !== def.trim();
    });
    onChange([...filtered, `${term}|${def}`]);
  };

  const handleUnpairTerm = (term: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const filtered = currentPairs.filter((p) => {
      const [t] = p.split('|');
      return t.trim() !== term.trim();
    });
    onChange(filtered);
  };

  const handleDefClick = (def: string) => {
    if (!isTouch) return;
    if (defToTerm.has(def)) return; // Already used
    if (selectedDef === def) {
      setSelectedDef(null);
    } else {
      setSelectedDef(def);
    }
  };

  const handleTermSlotClick = (term: string) => {
    if (!isTouch || !selectedDef) return;
    pairMatch(term, selectedDef);
    setSelectedDef(null);
  };

  return (
    <div className="flex flex-col gap-6 w-full select-none" style={{ WebkitUserSelect: 'none', userSelect: 'none' }}>
      <div className="text-sm font-bold text-[#6366F1] uppercase tracking-wider select-none">
        {isTouch 
          ? "Tap a Definition from the pool, then tap a Term's Drop Zone" 
          : "Drag a Definition from the pool and drop it into a Term's Drop Zone"}
      </div>

      <div className="flex flex-col md:flex-row gap-6 lg:gap-8 select-none">
        
        {/* LEFT COLUMN: TERMS WITH EMBEDDED DROP ZONES */}
        <div className="flex flex-col gap-4 w-full md:w-1/2 shrink-0 select-none">
          <div className="text-xs font-black text-[#1E1B4B] uppercase tracking-wider px-1 select-none">
            Terms & Drop Zones
          </div>
          {terms.map((term, idx) => {
            const isDragOver = dragOverTerm === term;
            const pairedDef = termToDef.get(term);
            
            let dropZoneClasses = "mt-3 p-4 rounded-xl border-2 transition-all flex items-center min-h-[4.5rem] select-none ";
            if (isDragOver) {
              dropZoneClasses += "border-[#FCD34D] bg-[#FEF3C7] border-dashed ring-2 ring-[#F59E0B]";
            } else if (pairedDef) {
              dropZoneClasses += "border-[#4F46E5] bg-[#EEF2FF] border-solid shadow-sm";
            } else if (isTouch && selectedDef) {
              dropZoneClasses += "border-[#A5B4FC] bg-[#F5F8FF] border-dashed hover:bg-[#EEF2FF] cursor-pointer";
            } else {
              dropZoneClasses += "border-[#E2E8F0] bg-[#F8FAFC] border-dashed text-[#94A3B8]";
            }

            return (
              <div key={idx} className="p-4 rounded-2xl border-2 border-[#E0E7FF] bg-white shadow-sm flex flex-col select-none">
                <div className="font-bold text-[#1E1B4B] text-base leading-snug px-1 select-none">
                  {term}
                </div>
                
                {/* Embedded Drop Zone */}
                <div
                  onDragOver={isTouch ? undefined : (e) => {
                    e.preventDefault();
                    setDragOverTerm(term);
                  }}
                  onDragLeave={isTouch ? undefined : () => {
                    setDragOverTerm(null);
                  }}
                  onDrop={isTouch ? undefined : (e) => {
                    e.preventDefault();
                    const droppedDef = e.dataTransfer.getData('text/plain');
                    if (droppedDef) {
                      pairMatch(term, droppedDef);
                    }
                    setDragOverTerm(null);
                  }}
                  onClick={() => handleTermSlotClick(term)}
                  className={dropZoneClasses}
                >
                  {pairedDef ? (
                    <div className="flex items-center justify-between w-full gap-3">
                      <span className="font-bold text-sm text-[#312E81] leading-relaxed">{pairedDef}</span>
                      <button
                        type="button"
                        onClick={(e) => handleUnpairTerm(term, e)}
                        className="p-1.5 hover:bg-[#C7D2FE] rounded-lg text-[#4F46E5] transition-colors shrink-0"
                        title="Unpair"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  ) : (
                    <div className="w-full text-center text-xs font-bold uppercase tracking-wider opacity-60 pointer-events-none">
                      {isTouch && selectedDef ? "Tap here to place" : "Drop definition here"}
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
            Unallocated Definitions
          </div>
          
          <div className="p-4 sm:p-5 rounded-2xl border-2 border-[#E2E8F0] bg-[#F8FAFC] flex flex-col gap-3 min-h-[20rem] select-none">
            {shuffledDefs.map((def, idx) => {
              const isUsed = defToTerm.has(def);
              const isSelected = selectedDef === def;
              const isDragged = draggedDef === def;
              
              let defClasses = "p-4 rounded-xl border-2 transition-all select-none ";
              if (isUsed) {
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
                  draggable={!isTouch && !isUsed}
                  onDragStart={isTouch || isUsed ? undefined : (e) => {
                    e.dataTransfer.setData('text/plain', def);
                    setDraggedDef(def);
                  }}
                  onDragEnd={isTouch || isUsed ? undefined : () => setDraggedDef(null)}
                  onClick={() => handleDefClick(def)}
                  className={defClasses}
                >
                  <div className={`text-sm leading-relaxed select-none ${isUsed ? 'text-[#64748B] font-medium' : 'text-[#1E1B4B] font-semibold'}`}>
                    {def}
                  </div>
                </div>
              );
            })}
            
            {shuffledDefs.every(def => defToTerm.has(def)) && (
              <div className="my-auto py-8 text-center text-[#64748B] font-medium text-sm">
                All definitions placed!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
