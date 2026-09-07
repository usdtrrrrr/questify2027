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
      <div className="text-xs font-bold text-[#6366F1] uppercase tracking-wider mb-1">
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
            cardClasses += 'border-emerald-500 bg-emerald-50/90 text-emerald-950 ring-2 ring-emerald-500/50 shadow-sm';
            checkboxClasses += 'border-emerald-600 bg-emerald-600 text-white';
            textClasses += 'text-emerald-950 font-bold';
          } else if (isUserWrong) {
            cardClasses += 'border-rose-500 bg-rose-50/90 text-rose-950 ring-2 ring-rose-500/50 shadow-sm';
            checkboxClasses += 'border-rose-600 bg-rose-600 text-white';
            textClasses += 'text-rose-950 font-bold';
          } else {
            cardClasses += 'border-slate-200 bg-slate-50/60 text-slate-400 opacity-60';
            checkboxClasses += 'border-slate-300 bg-white';
            textClasses += 'text-slate-500';
          }
        } else {
          if (isSelected) {
            cardClasses += 'border-[#4F46E5] bg-[#E0E7FF] cursor-pointer';
            checkboxClasses += 'border-[#4F46E5] bg-[#4F46E5] text-white';
            textClasses += 'text-[#1E1B4B] font-bold';
          } else {
            cardClasses += 'border-[#E0E7FF] bg-white hover:border-[#A5B4FC] hover:bg-slate-50/50 cursor-pointer';
            checkboxClasses += 'border-[#A5B4FC] bg-white';
            textClasses += 'text-[#475569]';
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
                  <span className="px-2.5 py-1 bg-emerald-600 text-white text-[11px] font-black rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1">
                    <Check className="w-3 h-3 stroke-[3]" /> {t('questions.correctOption')}
                  </span>
                )}
                {isUserWrong && (
                  <span className="px-2.5 py-1 bg-rose-600 text-white text-[11px] font-black rounded-lg uppercase tracking-wider shadow-sm flex items-center gap-1">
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

