'use client';

import { Check, X } from 'lucide-react';
import { SingleChoiceQuestion } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface SingleChoiceEvaluation {
  correct: boolean;
  correctAnswer: unknown;
  explanation?: string;
}

interface SingleChoiceInputProps {
  question: SingleChoiceQuestion;
  value: unknown;
  onChange: (val: string[]) => void;
  evaluation?: SingleChoiceEvaluation | null;
  disabled?: boolean;
}

export function SingleChoiceInput({
  question,
  value,
  onChange,
  evaluation,
  disabled
}: SingleChoiceInputProps) {
  const { t } = useLanguage();
  const options = question.options || [];
  const selectedValue = Array.isArray(value) && value.length > 0 ? value[0] : null;

  const isEvaluated = Boolean(evaluation);
  const isInputDisabled = disabled || isEvaluated;

  const correctOption = isEvaluated
    ? Array.isArray(evaluation?.correctAnswer)
      ? String(evaluation?.correctAnswer[0] ?? '').trim()
      : String(evaluation?.correctAnswer ?? '').trim()
    : null;

  return (
    <div className="flex flex-col gap-3 w-full" id={`single-choice-container-${question.id}`}>
      {options.map((opt, idx) => {
        const optText = typeof opt === 'string' ? opt : (opt as any)?.text ?? String(opt);
        const isSelected = selectedValue === optText;
        const isCorrect = isEvaluated && String(optText).trim() === correctOption;
        const isUserWrong = isEvaluated && isSelected && !isCorrect;

        let cardClasses = 'w-full text-left p-4 rounded-2xl border-2 transition-all duration-200 ease-out flex items-center justify-between gap-3 active:scale-[0.985] ';
        let radioClasses = 'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-200 ease-out ';
        let textClasses = 'font-medium leading-relaxed flex-1 text-sm sm:text-base transition-colors duration-200 ';

        if (isEvaluated) {
          if (isCorrect) {
            cardClasses += 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20 shadow-xs scale-[1.005]';
            radioClasses += 'border-emerald-600 bg-emerald-600 text-white scale-105';
            textClasses += 'text-emerald-900 font-bold';
          } else if (isUserWrong) {
            cardClasses += 'border-rose-500 bg-rose-50 text-rose-800 ring-2 ring-rose-500/20 shadow-xs scale-[1.005]';
            radioClasses += 'border-rose-600 bg-rose-600 text-white scale-105';
            textClasses += 'text-rose-900 font-bold';
          } else {
            cardClasses += 'border-slate-200 bg-slate-50/60 text-slate-400 opacity-60';
            radioClasses += 'border-slate-300 bg-white';
            textClasses += 'text-slate-500';
          }
        } else {
          if (isSelected) {
            cardClasses += 'border-indigo-600 bg-indigo-50/70 shadow-xs cursor-pointer ring-1 ring-indigo-600/30 scale-[1.01]';
            radioClasses += 'border-indigo-600 bg-indigo-600 scale-105';
            textClasses += 'text-slate-900 font-bold';
          } else {
            cardClasses += 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/80 hover:scale-[1.005] shadow-2xs cursor-pointer';
            radioClasses += 'border-slate-300 bg-white';
            textClasses += 'text-slate-700';
          }
        }

        return (
          <button
            key={idx}
            type="button"
            disabled={isInputDisabled}
            onClick={() => !isInputDisabled && onChange([optText])}
            id={`single-choice-option-${question.id}-${idx}`}
            className={cardClasses}
          >
            <div className="flex items-center gap-3.5 flex-1 min-w-0">
              <div className={radioClasses}>
                {isEvaluated ? (
                  isCorrect ? (
                    <Check className="w-3.5 h-3.5 stroke-[3] text-white" />
                  ) : isUserWrong ? (
                    <X className="w-3.5 h-3.5 stroke-[3] text-white" />
                  ) : null
                ) : (
                  isSelected && <div className="w-2 h-2 rounded-full bg-white" />
                )}
              </div>
              <span className={textClasses}>{optText}</span>
            </div>

            {/* Badges for evaluated state */}
            {isEvaluated && (
              <div className="shrink-0 flex items-center">
                {isCorrect && (
                  <span className="px-2.5 py-1 bg-success text-white text-[11px] font-bold rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1">
                    <Check className="w-3 h-3 stroke-[3]" /> {t('questions.correct')}
                  </span>
                )}
                {isUserWrong && (
                  <span className="px-2.5 py-1 bg-danger text-white text-[11px] font-bold rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1">
                    <X className="w-3 h-3 stroke-[3]" /> {t('questions.yourChoice')}
                  </span>
                )}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

