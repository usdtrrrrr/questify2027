'use client';

import { SingleChoiceQuestion } from '@/lib/types';

interface SingleChoiceInputProps {
  question: SingleChoiceQuestion;
  value: unknown;
  onChange: (val: string[]) => void;
}

export function SingleChoiceInput({ question, value, onChange }: SingleChoiceInputProps) {
  const options = question.options || [];
  const selectedValue = Array.isArray(value) && value.length > 0 ? value[0] : null;

  return (
    <div className="flex flex-col gap-3 w-full">
      {options.map((opt, idx) => {
        const isSelected = selectedValue === opt;
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onChange([opt])}
            className={`w-full text-left p-4 rounded-2xl border-4 transition-colors ${
              isSelected 
                ? 'border-[#4F46E5] bg-[#E0E7FF]' 
                : 'border-[#E0E7FF] bg-white hover:border-[#A5B4FC]'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                isSelected ? 'border-[#4F46E5] bg-[#4F46E5]' : 'border-[#A5B4FC] bg-white'
              }`}>
                {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
              </div>
              <span className={`font-medium ${isSelected ? 'text-[#1E1B4B]' : 'text-[#475569]'}`}>
                {opt}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
