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
        const isSelected = selectedValue === opt;
        const isCorrect = isEvaluated && String(opt).trim() === correctOption;
        const isUserWrong = isEvaluated && isSelected && !isCorrect;

        let cardClasses = 'w-full text-left p-4 rounded-2xl border-4 transition-all flex items-center justify-between gap-3 ';
        let radioClasses = 'w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ';
        let textClasses = 'font-medium leading-relaxed flex-1 ';

        if (isEvaluated) {
          if (isCorrect) {
            cardClasses += 'border-emerald-500 bg-emerald-50/90 text-emerald-950 ring-2 ring-emerald-500/50 shadow-sm';
            radioClasses += 'border-emerald-600 bg-emerald-600 text-white';
            textClasses += 'text-emerald-950 font-bold';
          } else if (isUserWrong) {
            cardClasses += 'border-rose-500 bg-rose-50/90 text-rose-950 ring-2 ring-rose-500/50 shadow-sm';
            radioClasses += 'border-rose-600 bg-rose-600 text-white';
            textClasses += 'text-rose-950 font-bold';
          } else {
            cardClasses += 'border-slate-200 bg-slate-50/60 text-slate-400 opacity-60';
            radioClasses += 'border-slate-300 bg-white';
            textClasses += 'text-slate-500';
          }
        } else {
          if (isSelected) {
            cardClasses += 'border-[#4F46E5] bg-[#E0E7FF] cursor-pointer';
            radioClasses += 'border-[#4F46E5] bg-[#4F46E5]';
            textClasses += 'text-[#1E1B4B] font-bold';
          } else {
            cardClasses += 'border-[#E0E7FF] bg-white hover:border-[#A5B4FC] hover:bg-slate-50/50 cursor-pointer';
            radioClasses += 'border-[#A5B4FC] bg-white';
            textClasses += 'text-[#475569]';
          }
        }

        return (
          <button
            key={idx}
            type="button"
            disabled={isInputDisabled}
            onClick={() => !isInputDisabled && onChange([opt])}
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
              <span className={textClasses}>{opt}</span>
            </div>

            {/* Badges for evaluated state */}
            {isEvaluated && (
              <div className="shrink-0 flex items-center">
                {isCorrect && (
                  <span className="px-2.5 py-1 bg-emerald-600 text-white text-[11px] font-black rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1">
                    <Check className="w-3 h-3 stroke-[3]" /> {t('questions.correct')}
                  </span>
                )}
                {isUserWrong && (
                  <span className="px-2.5 py-1 bg-rose-600 text-white text-[11px] font-black rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1">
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

