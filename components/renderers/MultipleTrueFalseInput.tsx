'use client';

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
  onChange: (val: (string | null)[]) => void;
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
  const statements = question.statements || [];
  const optionsList = Array.isArray(question.options) && question.options.length > 0
    ? question.options
    : ['True', 'False'];

  const currentValueArr: (string | null)[] = Array.isArray(value) 
    ? value 
    : new Array(statements.length).fill(null);

  const isEvaluated = Boolean(evaluation);
  const isInputDisabled = disabled || isEvaluated;

  const correctAnswersArr = isEvaluated && Array.isArray(evaluation?.correctAnswer)
    ? evaluation!.correctAnswer
    : [];

  const handleToggle = (index: number, val: string) => {
    if (isInputDisabled) return;
    const newArr = [...currentValueArr];
    while (newArr.length < statements.length) newArr.push(null);
    newArr[index] = val;
    onChange(newArr);
  };

  return (
    <div className="flex flex-col gap-4 w-full" id={`matrix-choice-container-${question.id}`}>
      {statements.map((stmt, idx) => {
        const currentVal = currentValueArr[idx];
        const correctVal = correctAnswersArr[idx];
        const isStatementCorrect = isEvaluated && correctVal !== undefined && 
          String(currentVal ?? '').trim().toLowerCase() === String(correctVal ?? '').trim().toLowerCase();

        return (
          <div 
            key={idx} 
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
                    onClick={() => handleToggle(idx, optLabel)}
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

