'use client';

import { Check } from 'lucide-react';
import { MultipleChoiceQuestion } from '@/lib/types';

interface MultipleChoiceInputProps {
  question: MultipleChoiceQuestion;
  value: unknown;
  onChange: (val: string[]) => void;
}

export function MultipleChoiceInput({ question, value, onChange }: MultipleChoiceInputProps) {
  const options = question.options || [];
  const selectedList: string[] = Array.isArray(value) ? (value as string[]) : [];

  const handleToggle = (opt: string) => {
    const isSelected = selectedList.includes(opt);
    const updated = isSelected
      ? selectedList.filter((item) => item !== opt)
      : [...selectedList, opt];
    onChange(updated);
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      <div className="text-xs font-bold text-[#6366F1] uppercase tracking-wider mb-1">
        Select all that apply
      </div>
      {options.map((opt, idx) => {
        const isSelected = selectedList.includes(opt);
        return (
          <button
            key={idx}
            type="button"
            onClick={() => handleToggle(opt)}
            className={`w-full text-left p-4 rounded-2xl border-4 transition-colors flex items-center justify-between gap-3 ${
              isSelected
                ? 'border-[#4F46E5] bg-[#E0E7FF]'
                : 'border-[#E0E7FF] bg-white hover:border-[#A5B4FC]'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-colors ${
                  isSelected
                    ? 'border-[#4F46E5] bg-[#4F46E5] text-white'
                    : 'border-[#A5B4FC] bg-white'
                }`}
              >
                {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
              </div>
              <span
                className={`font-medium ${
                  isSelected ? 'text-[#1E1B4B]' : 'text-[#475569]'
                }`}
              >
                {opt}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
