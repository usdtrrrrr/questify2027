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
            cardClasses += 'border-success bg-success/10 text-success ring-2 ring-success/50 shadow-sm';
            radioClasses += 'border-success bg-success text-white';
            textClasses += 'text-success font-semibold';
          } else if (isUserWrong) {
            cardClasses += 'border-danger bg-danger/10 text-danger ring-2 ring-danger/50 shadow-sm';
            radioClasses += 'border-danger bg-danger text-white';
            textClasses += 'text-danger font-semibold';
          } else {
            cardClasses += 'border-slate-200 bg-slate-50/60 text-slate-400 opacity-60';
            radioClasses += 'border-slate-300 bg-white';
            textClasses += 'text-slate-500';
          }
        } else {
          if (isSelected) {
            cardClasses += 'border-primary bg-primary/10 cursor-pointer';
            radioClasses += 'border-primary bg-primary';
            textClasses += 'text-ink font-black';
          } else {
            cardClasses += 'border-primary/20 bg-white hover:border-primary/40 hover:bg-slate-50/50 cursor-pointer';
            radioClasses += 'border-primary/40 bg-white';
            textClasses += 'text-slate-600';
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

