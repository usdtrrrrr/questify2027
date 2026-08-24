'use client';

import React from 'react';
import { Trash2 } from 'lucide-react';
import { AnswerEditorData } from '@/components/AnswerConfigurationEditor';

interface ChoiceEditorProps {
  data: AnswerEditorData;
  onChange: (updates: Partial<AnswerEditorData>) => void;
}

export function ChoiceEditor({ data, onChange }: ChoiceEditorProps) {
  const handleOptionChange = (index: number, value: string) => {
    const oldVal = data.options[index];
    const newOptions = [...data.options];
    newOptions[index] = value;

    let newCorrect = [...data.correct_answer];
    if (newCorrect.includes(oldVal)) {
      newCorrect = newCorrect.map(c => (c === oldVal ? value : c));
    }
    onChange({ options: newOptions, correct_answer: newCorrect });
  };

  const handleAddOption = () => {
    const newOpt = `Option ${data.options.length + 1}`;
    onChange({ options: [...data.options, newOpt] });
  };

  const handleRemoveOption = (index: number) => {
    const removedOpt = data.options[index];
    const newOptions = data.options.filter((_, i) => i !== index);
    const newCorrect = data.correct_answer.filter(c => c !== removedOpt);
    onChange({ options: newOptions, correct_answer: newCorrect });
  };

  const handleToggleCorrectOption = (opt: string) => {
    if (data.question_type === 'single_choice') {
      onChange({ correct_answer: [opt] });
    } else {
      if (data.correct_answer.includes(opt)) {
        onChange({ correct_answer: data.correct_answer.filter(c => c !== opt) });
      } else {
        onChange({ correct_answer: [...data.correct_answer, opt] });
      }
    }
  };

  const isRadio = data.question_type === 'single_choice';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-bold text-gray-700">Options</span>
        <button 
          type="button"
          onClick={handleAddOption}
          className="text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
        >
          + Add Option
        </button>
      </div>

      {data.options.length === 0 && (
        <p className="text-sm text-gray-500 italic">No options added yet. Click &quot;+ Add Option&quot; to add one.</p>
      )}

      {data.options.map((opt, i) => {
        const isCorrect = data.correct_answer.includes(opt);

        return (
          <div key={i} className="flex items-center gap-3">
            <input
              type={isRadio ? 'radio' : 'checkbox'}
              name="correct_answer_choice"
              checked={isCorrect}
              onChange={() => handleToggleCorrectOption(opt)}
              className="w-5 h-5 text-indigo-600 focus:ring-indigo-500 rounded border-gray-300 cursor-pointer"
              title="Mark as correct answer"
            />
            <input
              type="text"
              value={opt}
              onChange={(e) => handleOptionChange(i, e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
              placeholder={`Option ${i + 1}`}
            />
            <button 
              type="button"
              onClick={() => handleRemoveOption(i)}
              className="p-2 text-gray-400 hover:text-red-600 transition-colors"
              title="Remove option"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
