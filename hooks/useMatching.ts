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

  const terms = (question.terms || []).map((t) => String(t || '').trim()).filter(Boolean);
  const shuffledDefs = (question.shuffledDefinitions || [])
    .map((d) => String(d || '').trim())
    .filter(Boolean);

  const currentPairs: string[] = Array.isArray(value) ? (value as string[]) : [];
  const termToDef = new Map<string, string>();
  const defToTerm = new Map<string, string>();

  currentPairs.forEach((pair) => {
    if (typeof pair !== 'string') return;
    const [tStr, ...rest] = pair.split('|');
    const d = rest.join('|');
    if (tStr && d && tStr.trim() && d.trim()) {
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
        if (tStr && d && tStr.trim() && d.trim()) {
          correctPairsSet.add(`${tStr.trim()}|${d.trim()}`);
        }
      }
    });
  }

  // Automatically clear selectedDef if it has been allocated to a term
  if (selectedDef && defToTerm.has(selectedDef.trim())) {
    setSelectedDef(null);
  }

  const pairMatch = (term: string, def: string) => {
    if (isInputDisabled) return;
    const cleanTerm = term.trim();
    const cleanDef = def.trim();
    if (!cleanTerm || !cleanDef) return;

    setSelectedDef(null);

    const filtered = currentPairs.filter((p) => {
      if (typeof p !== 'string') return false;
      const [tStr, ...rest] = p.split('|');
      const d = rest.join('|');
      return tStr.trim() !== cleanTerm && d.trim() !== cleanDef;
    });
    onChange([...filtered, `${cleanTerm}|${cleanDef}`]);
  };

  const handleUnpairTerm = (term: string, e?: React.MouseEvent) => {
    if (isInputDisabled) return;
    if (e) e.stopPropagation();
    setSelectedDef(null);
    const cleanTerm = term.trim();
    const filtered = currentPairs.filter((p) => {
      if (typeof p !== 'string') return false;
      const [tStr] = p.split('|');
      return tStr.trim() !== cleanTerm;
    });
    onChange(filtered);
  };

  const handleDefClick = (def: string) => {
    if (isInputDisabled) return;
    const cleanDef = def.trim();
    if (!cleanDef) return;
    if (defToTerm.has(cleanDef)) return; // Already allocated
    if (selectedDef === cleanDef) {
      setSelectedDef(null); // Deselect on second click
    } else {
      setSelectedDef(cleanDef); // Highlight selected
    }
  };

  const handleTermSlotClick = (term: string) => {
    if (isInputDisabled) return;
    const cleanTerm = term.trim();
    if (!cleanTerm) return;

    if (selectedDef) {
      pairMatch(cleanTerm, selectedDef);
      setSelectedDef(null);
    }
  };

  const handleSetDraggedDef = (def: string | null) => {
    if (def !== null) {
      setSelectedDef(null);
    }
    setDraggedDef(def);
  };

  return {
    isTouch,
    selectedDef,
    setSelectedDef,
    draggedDef,
    setDraggedDef: handleSetDraggedDef,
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
