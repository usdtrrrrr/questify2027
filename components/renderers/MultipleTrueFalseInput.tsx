// components/renderers/MultipleTrueFalseInput.tsx — Matrix & True/False input renderer
'use client';

import { useMemo } from 'react';
import { Check, X } from 'lucide-react';
import { MultipleTrueFalseQuestion } from '@/lib/types';

export interface MultipleTrueFalseEvaluation {
  correct: boolean;
  correctAnswer: unknown;
  explanation?: string;
}

interface MultipleTrueFalseInputProps {
  question: MultipleTrueFalseQuestion;
  value: unknown;
  onChange: (val: Record<string, string>) => void;
  evaluation?: MultipleTrueFalseEvaluation | null;
  disabled?: boolean;
}

/**
 * Detects if the option list represents a polar binary pair (Đúng/Sai, Có/Không, True/False, Yes/No).
 * Only genuine opposite evaluation pairs should use green/red semantic coloring.
 * All other 2-option pairs (e.g. "Máy in Phun" / "Máy in Laser") and 3+ options are neutral multi-column choices.
 */
function isPolarBinaryOptions(options: string[]): boolean {
  if (options.length !== 2) return false;
  const o1 = String(options[0]).trim().toLowerCase();
  const o2 = String(options[1]).trim().toLowerCase();

  const pairs: Array<[Set<string>, Set<string>]> = [
    // True / False
    [new Set(['true', 't']), new Set(['false', 'f'])],
    // Đúng / Sai
    [new Set(['đúng', 'dung', 'đ', 'd']), new Set(['sai', 's'])],
    // Có / Không
    [new Set(['có', 'co', 'c']), new Set(['không', 'khong', 'k'])],
    // Yes / No
    [new Set(['yes', 'y']), new Set(['no', 'n'])],
    // Đạt / Không đạt (Pass / Fail)
    [new Set(['đạt', 'dat', 'pass']), new Set(['không đạt', 'khong dat', 'fail'])],
  ];

  return pairs.some(([posSet, negSet]) => {
    return (
      (posSet.has(o1) && negSet.has(o2)) ||
      (negSet.has(o1) && posSet.has(o2))
    );
  });
}

function isPositivePolarOption(opt: string): boolean {
  const clean = String(opt).trim().toLowerCase();
  const positiveSet = new Set([
    'true', 't',
    'đúng', 'dung', 'đ', 'd',
    'có', 'co', 'c',
    'yes', 'y',
    'đạt', 'dat', 'pass'
  ]);
  return positiveSet.has(clean);
}

export function MultipleTrueFalseInput({
  question,
  value,
  onChange,
  evaluation,
  disabled
}: MultipleTrueFalseInputProps) {
  const statements = useMemo(() => question.statements || [], [question.statements]);
  const optionsList = useMemo(() => {
    return Array.isArray(question.options) && question.options.length > 0
      ? question.options
      : ['True', 'False'];
  }, [question.options]);

  const isPolarPair = useMemo(() => isPolarBinaryOptions(optionsList), [optionsList]);

  const isEvaluated = Boolean(evaluation);
  const isInputDisabled = disabled || isEvaluated;

  // Normalized map of user's selected answers by statement text
  const currentMap: Record<string, string> = useMemo(() => {
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      return value as Record<string, string>;
    }
    if (Array.isArray(value)) {
      const map: Record<string, string> = {};
      statements.forEach((stmt, idx) => {
        if (value[idx] !== null && value[idx] !== undefined) {
          map[String(stmt).trim()] = String(value[idx]);
        }
      });
      return map;
    }
    return {};
  }, [value, statements]);

  // Normalized map of correct answers by statement text
  const correctMap: Record<string, string> = useMemo(() => {
    if (!evaluation) return {};
    const raw = evaluation.correctAnswer;
    if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
      const map: Record<string, string> = {};
      Object.entries(raw as Record<string, any>).forEach(([k, v]) => {
        map[k.trim()] = String(v ?? '');
      });
      return map;
    }
    if (Array.isArray(raw)) {
      const map: Record<string, string> = {};
      const originalStatements = Array.isArray(question.statements) ? question.statements : statements;
      originalStatements.forEach((stmt, idx) => {
        if (raw[idx] !== null && raw[idx] !== undefined) {
          map[String(stmt).trim()] = String(raw[idx]);
        }
      });
      return map;
    }
    return {};
  }, [evaluation, question.statements, statements]);

  const handleToggle = (stmtText: string, val: string) => {
    if (isInputDisabled) return;
    const cleanKey = stmtText.trim();
    const updated = { ...currentMap, [cleanKey]: val };
    onChange(updated);
  };

  return (
    <div className="flex flex-col gap-4 w-full" id={`matrix-choice-container-${question.id}`}>
      {statements.map((stmt, idx) => {
        const stmtKey = String(stmt).trim();
        const currentVal = currentMap[stmtKey];
        const correctVal = correctMap[stmtKey];
        const isStatementCorrect = isEvaluated && correctVal !== undefined && 
          String(currentVal ?? '').trim().toLowerCase() === String(correctVal ?? '').trim().toLowerCase();

        return (
          <div 
            key={stmtKey || idx} 
            id={`matrix-row-${question.id}-${idx}`}
            className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl border-2 transition-all gap-4 ${
              isEvaluated 
                ? isStatementCorrect 
                  ? 'bg-emerald-50/70 border-emerald-300 shadow-2xs' 
                  : 'bg-rose-50/70 border-rose-300 shadow-2xs'
                : 'bg-white dark:bg-slate-900/60 border-slate-200/90 dark:border-slate-800 hover:border-slate-300 shadow-2xs'
            }`}
          >
            <span className={`font-medium flex-1 text-sm sm:text-base leading-relaxed ${
              isEvaluated 
                ? isStatementCorrect ? 'text-emerald-900 dark:text-emerald-200 font-bold' : 'text-rose-900 dark:text-rose-200 font-bold' 
                : 'text-slate-800 dark:text-slate-200'
            }`}>
              {stmt}
            </span>

            {/* Segmented Control Track for 2-Option Pairs */}
            {optionsList.length === 2 ? (
              <div className="relative flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700 min-w-[200px] sm:min-w-[260px] shrink-0 shadow-2xs">
                {/* Sliding Background Pill */}
                {(() => {
                  const selectedIdx = optionsList.findIndex(
                    (opt) => String(currentVal ?? '').trim().toLowerCase() === String(opt).trim().toLowerCase()
                  );
                  if (selectedIdx === -1) return null;

                  const isFirstSelected = selectedIdx === 0;

                  let sliderBg: string;
                  if (isPolarPair) {
                    // Polar binary pair: true/false or có/không uses green/red
                    const selectedLabel = String(optionsList[selectedIdx]).trim().toLowerCase();
                    const isPositive = isPositivePolarOption(selectedLabel);
                    sliderBg = isPositive ? 'bg-emerald-600 shadow-emerald-500/20' : 'bg-rose-600 shadow-rose-500/20';
                    if (isEvaluated) {
                      sliderBg = isStatementCorrect ? 'bg-emerald-600 ring-2 ring-emerald-400' : 'bg-rose-600 ring-2 ring-rose-400';
                    }
                  } else {
                    // Neutral multi-column pair (e.g. Máy in Phun / Máy in Laser):
                    // Bỏ đỏ/xanh ngữ nghĩa, dùng duy nhất màu tím/chàm theo theme chính của app!
                    if (isEvaluated) {
                      sliderBg = isStatementCorrect ? 'bg-emerald-600 ring-2 ring-emerald-400' : 'bg-rose-600 ring-2 ring-rose-400';
                    } else {
                      sliderBg = 'bg-primary shadow-md shadow-primary/25';
                    }
                  }

                  return (
                    <div
                      className={`absolute inset-y-1 w-[calc(50%-4px)] rounded-xl shadow-xs transition-transform duration-200 ease-out pointer-events-none ${sliderBg}`}
                      style={{
                        transform: isFirstSelected ? 'translateX(0px)' : 'translateX(calc(100% + 8px))'
                      }}
                    />
                  );
                })()}

                {optionsList.map((optLabel, optIdx) => {
                  const isThisSelected =
                    currentVal !== undefined &&
                    currentVal !== null &&
                    String(currentVal).trim().toLowerCase() === String(optLabel).trim().toLowerCase();
                  const isThisCorrect =
                    isEvaluated &&
                    correctVal !== undefined &&
                    String(correctVal).trim().toLowerCase() === String(optLabel).trim().toLowerCase();
                  const isThisUserWrong = isEvaluated && isThisSelected && !isThisCorrect;

                  let textColor = 'text-slate-600 dark:text-slate-300 hover:text-slate-900';
                  if (isThisSelected) {
                    textColor = 'text-white font-black';
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={isInputDisabled}
                      onClick={() => handleToggle(stmtKey, optLabel)}
                      id={`matrix-btn-${question.id}-${idx}-${optIdx}`}
                      className={`relative z-10 flex-1 px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 text-center ${textColor} ${
                        isInputDisabled && !isThisSelected ? 'opacity-40 cursor-not-allowed' : ''
                      }`}
                    >
                      {isEvaluated && isThisCorrect && <Check className="w-3.5 h-3.5 stroke-[3] text-white shrink-0" />}
                      {isEvaluated && isThisUserWrong && <X className="w-3.5 h-3.5 stroke-[3] text-white shrink-0" />}
                      <span className="truncate">{optLabel}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Multi-Column Matrix for 3+ options */
              <div className="flex gap-2 shrink-0 flex-wrap">
                {optionsList.map((optLabel, optIdx) => {
                  const isThisSelected =
                    currentVal !== undefined &&
                    currentVal !== null &&
                    String(currentVal).trim().toLowerCase() === String(optLabel).trim().toLowerCase();
                  const isThisCorrect =
                    isEvaluated &&
                    correctVal !== undefined &&
                    String(correctVal).trim().toLowerCase() === String(optLabel).trim().toLowerCase();
                  const isThisUserWrong = isEvaluated && isThisSelected && !isThisCorrect;

                  let btnClasses =
                    'px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl font-bold border transition-all duration-200 ease-out flex items-center justify-center gap-1.5 text-xs sm:text-sm active:scale-95 cursor-pointer ';

                  if (isEvaluated) {
                    if (isThisCorrect) {
                      btnClasses += 'bg-emerald-600 border-emerald-600 text-white ring-2 ring-emerald-400 shadow-sm font-black scale-105';
                    } else if (isThisUserWrong) {
                      btnClasses += 'bg-rose-600 border-rose-600 text-white ring-2 ring-rose-400 shadow-sm font-black scale-105';
                    } else {
                      btnClasses += 'bg-slate-100 border-slate-200 text-slate-400 opacity-40';
                    }
                  } else {
                    if (isThisSelected) {
                      // Neutral column selected: Single purple/indigo theme color
                      btnClasses += 'bg-primary border-primary text-white shadow-sm shadow-primary/25 font-bold scale-[1.02]';
                    } else {
                      // Neutral column unselected: Light gray background
                      btnClasses +=
                        'bg-slate-100 dark:bg-slate-800/80 border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 hover:text-slate-900';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={isInputDisabled}
                      onClick={() => handleToggle(stmtKey, optLabel)}
                      id={`matrix-btn-${question.id}-${idx}-${optIdx}`}
                      className={btnClasses}
                    >
                      {isEvaluated && isThisCorrect && <Check className="w-3.5 h-3.5 stroke-[3] shrink-0" />}
                      {isEvaluated && isThisUserWrong && <X className="w-3.5 h-3.5 stroke-[3] shrink-0" />}
                      <span>{optLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
