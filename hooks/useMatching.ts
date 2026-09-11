/**
 * @file useMatching.ts
 * @description Custom hook for managing state and logic of Drag-and-Drop / Tap-to-match questions.
 */

import { useState, useSyncExternalStore } from 'react';
import { MatchingQuestion } from '@/lib/types';

export interface MatchingEvaluation {
  correct: boolean;
  correctAnswer: unknown;
  explanation?: string;
}

export interface UseMatchingParams {
  question: MatchingQuestion;
  value: unknown;
  onChange: (val: string[]) => void;
  evaluation?: MatchingEvaluation | null;
  disabled?: boolean;
}

export function useMatching({
  question,
  value,
  onChange,
  evaluation,
  disabled
}: UseMatchingParams) {
  const isTouch = useSyncExternalStore(
    () => () => {},
    () =>
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)),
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

  return {
    isTouch,
    selectedDef,
    setSelectedDef,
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
  };
}
