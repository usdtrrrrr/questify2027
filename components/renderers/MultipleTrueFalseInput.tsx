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

export function MultipleTrueFalseInput({
  question,
  value,
  onChange,
  evaluation,
  disabled
}: MultipleTrueFalseInputProps) {
  const statements = useMemo(() => question.statements || [], [question.statements]);
  const optionsList = Array.isArray(question.options) && question.options.length > 0
    ? question.options
    : ['True', 'False'];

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
                : 'bg-white border-slate-200/90 hover:border-slate-300 shadow-2xs'
            }`}
          >
            <span className={`font-medium flex-1 text-sm sm:text-base leading-relaxed ${
              isEvaluated 
                ? isStatementCorrect ? 'text-emerald-900 font-bold' : 'text-rose-900 font-bold' 
                : 'text-slate-800'
            }`}>
              {stmt}
            </span>

            <div className="flex gap-2 shrink-0">
              {optionsList.map((optLabel, optIdx) => {
                const isThisSelected = currentVal !== undefined && currentVal !== null && 
                  String(currentVal).trim().toLowerCase() === String(optLabel).trim().toLowerCase();
                const isThisCorrect = isEvaluated && correctVal !== undefined && 
                  String(correctVal).trim().toLowerCase() === String(optLabel).trim().toLowerCase();
                const isThisUserWrong = isEvaluated && isThisSelected && !isThisCorrect;

                let btnClasses = 'px-5 py-2.5 rounded-xl font-bold border-2 transition-all flex items-center gap-1.5 text-xs sm:text-sm ';

                if (isEvaluated) {
                  if (isThisCorrect) {
                    btnClasses += 'bg-success border-success text-white ring-2 ring-success/50 shadow-sm font-black';
                  } else if (isThisUserWrong) {
                    btnClasses += 'bg-danger border-danger text-white ring-2 ring-danger/50 shadow-sm font-black';
                  } else {
                    btnClasses += 'bg-slate-100 border-slate-200 text-slate-400 opacity-40';
                  }
                } else {
                  if (isThisSelected) {
                    if (optLabel.toLowerCase() === 'true' || optLabel.toLowerCase() === 'đúng') {
                      btnClasses += 'bg-success border-success text-white shadow-sm cursor-pointer';
                    } else if (optLabel.toLowerCase() === 'false' || optLabel.toLowerCase() === 'sai') {
                      btnClasses += 'bg-danger border-danger text-white shadow-sm cursor-pointer';
                    } else {
                      btnClasses += 'bg-primary border-primary text-white shadow-sm cursor-pointer';
                    }
                  } else {
                    btnClasses += 'bg-paper border-primary/10 text-slate-600 hover:border-primary hover:text-primary cursor-pointer';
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
                    {isEvaluated && isThisCorrect && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    {isEvaluated && isThisUserWrong && <X className="w-3.5 h-3.5 stroke-[3]" />}
                    <span>{optLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
