'use client';

import { Check, X } from 'lucide-react';
import { MultipleChoiceQuestion } from '@/lib/types';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface MultipleChoiceEvaluation {
  correct: boolean;
  correctAnswer: unknown;
  explanation?: string;
}

interface MultipleChoiceInputProps {
  question: MultipleChoiceQuestion;
  value: unknown;
  onChange: (val: string[]) => void;
  evaluation?: MultipleChoiceEvaluation | null;
  disabled?: boolean;
}

export function MultipleChoiceInput({
  question,
  value,
  onChange,
  evaluation,
  disabled
}: MultipleChoiceInputProps) {
  const { t } = useLanguage();
  const options = question.options || [];
  const selectedList: string[] = Array.isArray(value) ? (value as string[]) : [];

  const isEvaluated = Boolean(evaluation);
  const isInputDisabled = disabled || isEvaluated;

  const correctAnswersList = isEvaluated
    ? Array.isArray(evaluation?.correctAnswer)
      ? evaluation!.correctAnswer.map((item) => String(item).trim())
      : [String(evaluation?.correctAnswer ?? '').trim()]
    : [];

  const correctAnswersSet = new Set(correctAnswersList);

  const handleToggle = (opt: string) => {
    if (isInputDisabled) return;
    const isSelected = selectedList.includes(opt);
    const updated = isSelected
      ? selectedList.filter((item) => item !== opt)
      : [...selectedList, opt];
    onChange(updated);
  };

  return (
    <div className="flex flex-col gap-3 w-full" id={`multiple-choice-container-${question.id}`}>
      <div className="text-xs font-bold text-primary uppercase tracking-wider mb-1">
        {t('questions.selectAllThatApply')}
      </div>
      {options.map((opt, idx) => {
        const isSelected = selectedList.includes(opt);
        const isCorrect = isEvaluated && correctAnswersSet.has(String(opt).trim());
        const isUserWrong = isEvaluated && isSelected && !isCorrect;

        let cardClasses = 'w-full text-left p-4 rounded-2xl border-4 transition-all flex items-center justify-between gap-3 ';
        let checkboxClasses = 'w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ';
        let textClasses = 'font-medium leading-relaxed flex-1 ';

        if (isEvaluated) {
          if (isCorrect) {
            cardClasses += 'border-success bg-success/10 text-success ring-2 ring-success/50 shadow-sm';
            checkboxClasses += 'border-success bg-success text-white';
            textClasses += 'text-success font-semibold';
          } else if (isUserWrong) {
            cardClasses += 'border-danger bg-danger/10 text-danger ring-2 ring-danger/50 shadow-sm';
            checkboxClasses += 'border-danger bg-danger text-white';
            textClasses += 'text-danger font-semibold';
          } else {
            cardClasses += 'border-slate-200 bg-slate-50/60 text-slate-400 opacity-60';
            checkboxClasses += 'border-slate-300 bg-white';
            textClasses += 'text-slate-500';
          }
        } else {
          if (isSelected) {
            cardClasses += 'border-primary bg-primary/10 cursor-pointer';
            checkboxClasses += 'border-primary bg-primary text-white';
            textClasses += 'text-ink font-black';
          } else {
            cardClasses += 'border-primary/20 bg-white hover:border-primary/40 hover:bg-slate-50/50 cursor-pointer';
            checkboxClasses += 'border-primary/40 bg-white';
            textClasses += 'text-slate-600';
          }
        }

        return (
          <button
            key={idx}
            type="button"
            disabled={isInputDisabled}
            onClick={() => handleToggle(opt)}
            id={`multiple-choice-option-${question.id}-${idx}`}
            className={cardClasses}
          >
            <div className="flex items-center gap-3.5 flex-1 min-w-0">
              <div className={checkboxClasses}>
                {isEvaluated ? (
                  isCorrect ? (
                    <Check className="w-4 h-4 stroke-[3] text-white" />
                  ) : isUserWrong ? (
                    <X className="w-4 h-4 stroke-[3] text-white" />
                  ) : null
                ) : (
                  isSelected && <Check className="w-4 h-4 stroke-[3]" />
                )}
              </div>
              <span className={textClasses}>{opt}</span>
            </div>

            {/* Badges for evaluated state */}
            {isEvaluated && (
              <div className="shrink-0 flex items-center">
                {isCorrect && (
                  <span className="px-2.5 py-1 bg-success text-white text-[11px] font-bold rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1">
                    <Check className="w-3 h-3 stroke-[3]" /> {t('questions.correctOption')}
                  </span>
                )}
                {isUserWrong && (
                  <span className="px-2.5 py-1 bg-danger text-white text-[11px] font-bold rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1">
                    <X className="w-3 h-3 stroke-[3]" /> {t('questions.incorrectPick')}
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

