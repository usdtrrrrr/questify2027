'use client';

import { MultipleTrueFalseQuestion } from '@/lib/types';

interface MultipleTrueFalseInputProps {
  question: MultipleTrueFalseQuestion;
  value: unknown;
  onChange: (val: (string | null)[]) => void;
}

export function MultipleTrueFalseInput({ question, value, onChange }: MultipleTrueFalseInputProps) {
  const statements = question.statements || [];
  const labelTrue = question.options?.[0] || 'True';
  const labelFalse = question.options?.[1] || 'False';
  
  const currentValueArr = Array.isArray(value) ? value : new Array(statements.length).fill(null);

  const handleToggle = (index: number, val: string) => {
    const newArr = [...currentValueArr];
    while (newArr.length < statements.length) newArr.push(null);
    newArr[index] = val;
    onChange(newArr);
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      {statements.map((stmt, idx) => {
        const currentVal = currentValueArr[idx];
        return (
          <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white rounded-2xl border-4 border-[#E0E7FF] gap-4">
            <span className="text-[#1E1B4B] font-medium flex-1">
              {stmt}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleToggle(idx, labelTrue)}
                className={`px-6 py-2 rounded-xl font-bold border-2 transition-colors ${
                  currentVal === labelTrue
                    ? 'bg-[#10B981] border-[#059669] text-white'
                    : 'bg-[#F9FAFB] border-[#E0E7FF] text-[#475569] hover:border-[#10B981]'
                }`}
              >
                {labelTrue}
              </button>
              <button
                type="button"
                onClick={() => handleToggle(idx, labelFalse)}
                className={`px-6 py-2 rounded-xl font-bold border-2 transition-colors ${
                  currentVal === labelFalse
                    ? 'bg-[#EF4444] border-[#DC2626] text-white'
                    : 'bg-[#F9FAFB] border-[#E0E7FF] text-[#475569] hover:border-[#EF4444]'
                }`}
              >
                {labelFalse}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
