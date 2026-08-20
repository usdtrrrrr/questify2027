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
  const [selectedTerm, setSelectedTerm] = useState<string | null>(null);
  const [selectedDef, setSelectedDef] = useState<string | null>(null);

  useEffect(() => {
    setSelectedTerm(null);
    setSelectedDef(null);
  }, [question.id]);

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

  const handleTermClick = (term: string) => {
    if (selectedDef) {
      pairMatch(term, selectedDef);
      setSelectedDef(null);
      setSelectedTerm(null);
    } else {
      setSelectedTerm(selectedTerm === term ? null : term);
    }
  };

  const handleDefClick = (def: string) => {
    if (selectedTerm) {
      pairMatch(selectedTerm, def);
      setSelectedTerm(null);
      setSelectedDef(null);
    } else {
      setSelectedDef(selectedDef === def ? null : def);
    }
  };

  const handleUnpairTerm = (term: string) => {
    const filtered = currentPairs.filter((p) => {
      const [t] = p.split('|');
      return t.trim() !== term.trim();
    });
    onChange(filtered);
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      <div className="text-xs font-bold text-[#6366F1] uppercase tracking-wider">
        Tap a Term, then tap its matching Definition to pair them
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left Column: Terms */}
        <div className="flex flex-col gap-3">
          <div className="text-xs font-black text-[#1E1B4B] uppercase tracking-wider px-1">
            Terms
          </div>
          {terms.map((term, idx) => {
            const isSelected = selectedTerm === term;
            const pairedDef = termToDef.get(term);
            return (
              <div
                key={idx}
                onClick={() => handleTermClick(term)}
                className={`p-4 rounded-2xl border-4 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#FCD34D] bg-[#FEF3C7] shadow-md ring-2 ring-[#F59E0B]'
                    : pairedDef
                    ? 'border-[#4F46E5] bg-[#EEF2FF]'
                    : 'border-[#E0E7FF] bg-white hover:border-[#A5B4FC]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#1E1B4B] text-base">{term}</span>
                  {pairedDef && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUnpairTerm(term);
                      }}
                      className="p-1 hover:bg-[#E0E7FF] rounded-lg text-[#4F46E5] font-bold transition-colors"
                      title="Unpair"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {pairedDef && (
                  <div className="mt-2 pt-2 border-t border-[#C7D2FE] text-xs text-[#4338CA] leading-relaxed">
                    <span className="font-semibold text-[#6366F1]">↳ Paired: </span>
                    {pairedDef}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right Column: Definitions */}
        <div className="flex flex-col gap-3">
          <div className="text-xs font-black text-[#1E1B4B] uppercase tracking-wider px-1">
            Definitions
          </div>
          {shuffledDefs.map((def, idx) => {
            const isSelected = selectedDef === def;
            const pairedTerm = defToTerm.get(def);
            return (
              <div
                key={idx}
                onClick={() => handleDefClick(def)}
                className={`p-4 rounded-2xl border-4 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#FCD34D] bg-[#FEF3C7] shadow-md ring-2 ring-[#F59E0B]'
                    : pairedTerm
                    ? 'border-[#4F46E5] bg-[#EEF2FF]'
                    : 'border-[#E0E7FF] bg-white hover:border-[#A5B4FC]'
                }`}
              >
                <div className="text-sm text-[#475569] leading-relaxed font-medium">
                  {def}
                </div>
                {pairedTerm && (
                  <div className="mt-2 pt-2 border-t border-[#C7D2FE] text-xs font-bold text-[#4338CA]">
                    ✓ Matched with: <span className="underline">{pairedTerm}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
