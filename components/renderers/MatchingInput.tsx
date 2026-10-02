'use client';

import React from 'react';
import { MatchingQuestion } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useMatching, type MatchingEvaluation } from '@/hooks/useMatching';
import { MatchingDefinitionCard } from './MatchingDefinitionCard';
import { MatchingDropZone } from './MatchingDropZone';

export type { MatchingEvaluation };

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

  const {
    selectedDef,
    draggedDef,
    setDraggedDef,
    dragOverTerm,
    setDragOverTerm,
    isEvaluated,
    isInputDisabled,
    terms,
    shuffledDefs,
    termToDef,
    defToTerm,
    correctPairsSet,
    pairMatch,
    handleUnpairTerm,
    handleDefClick,
    handleTermSlotClick
  } = useMatching({
    question,
    value,
    onChange,
    evaluation,
    disabled
  });

  // Filter out definitions that are already allocated to a term (they disappear from pool into drop zones)
  // and discard any empty/whitespace-only items so no empty box is rendered
  const unallocatedDefs = shuffledDefs.filter(
    (def) => typeof def === 'string' && def.trim().length > 0 && !defToTerm.has(def.trim())
  );

  return (
    <div
      className="flex flex-col gap-6 w-full select-none"
      style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
      id={`matching-container-${question.id}`}
    >
      <div className="text-sm font-bold text-primary uppercase tracking-wider select-none">
        {isEvaluated
          ? t('questions.matchingEvaluated')
          : t('questions.matchingCombinedHelp')}
      </div>

      <div className="flex flex-col md:flex-row gap-6 lg:gap-8 select-none">
        {/* LEFT COLUMN: TERMS WITH EMBEDDED DROP ZONES */}
        <div className="flex flex-col gap-4 w-full md:w-1/2 shrink-0 select-none">
          <div className="text-xs font-black text-ink uppercase tracking-wider px-1 select-none">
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

            return (
              <MatchingDropZone
                key={idx}
                term={term}
                idx={idx}
                questionId={question.id}
                pairedDef={pairedDef}
                isEvaluated={isEvaluated}
                isPairCorrect={isPairCorrect}
                isPairWrong={isPairWrong}
                isDragOver={isDragOver}
                isInputDisabled={isInputDisabled}
                selectedDef={selectedDef}
                onDrop={(droppedDef) => {
                  pairMatch(term, droppedDef);
                  setDragOverTerm(null);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverTerm(term);
                }}
                onDragLeave={() => setDragOverTerm(null)}
                onTermClick={() => handleTermSlotClick(term)}
                onUnpair={(e) => handleUnpairTerm(term, e)}
              />
            );
          })}
        </div>

        {/* RIGHT COLUMN: DEFINITIONS POOL */}
        <div className="flex flex-col gap-3 w-full md:w-1/2 select-none">
          <div className="text-xs font-black text-ink uppercase tracking-wider px-1 select-none flex items-center justify-between">
            <span>
              {isEvaluated ? t('questions.definitionsPool') : t('questions.unallocatedDefs')}
            </span>
            <span className="text-[11px] font-semibold text-slate-400 lowercase">
              ({unallocatedDefs.length})
            </span>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl border-2 border-slate-200 bg-slate-50/50 flex flex-col gap-3 min-h-[20rem] select-none">
            {unallocatedDefs.map((def, idx) => {
              const isSelected = !isInputDisabled && selectedDef === def;
              const isDragged = !isInputDisabled && draggedDef === def;

              return (
                <MatchingDefinitionCard
                  key={`${def}-${idx}`}
                  def={def}
                  idx={idx}
                  isSelected={isSelected}
                  isDragged={isDragged}
                  isInputDisabled={isInputDisabled}
                  onSelect={handleDefClick}
                  onDragStart={(cleanDef, e) => {
                    e.dataTransfer.setData('text/plain', cleanDef);
                    setDraggedDef(cleanDef);
                  }}
                  onDragEnd={() => setDraggedDef(null)}
                />
              );
            })}

            {unallocatedDefs.length === 0 && (
              <div className="my-auto py-10 text-center text-slate-500 font-medium text-sm flex flex-col items-center gap-1">
                <span className="font-bold text-emerald-600">✓</span>
                <span>{t('questions.allDefsPlaced')}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
