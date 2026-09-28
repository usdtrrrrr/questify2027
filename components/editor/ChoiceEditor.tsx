'use client';

import React from 'react';
import { Trash2, Pin } from 'lucide-react';
import { AnswerEditorData, QuestionOption } from '@/lib/types';
import { isPinnedOption, isAutoPinnedText } from '@/lib/shuffle-options';

interface ChoiceEditorProps {
  data: AnswerEditorData;
  onChange: (updates: Partial<AnswerEditorData>) => void;
}

export function ChoiceEditor({ data, onChange }: ChoiceEditorProps) {
  const options = (data.options || []) as QuestionOption[];

  const handleOptionChange = (index: number, value: string) => {
    const current = options[index];
    const oldVal = typeof current === 'string' ? current : current?.text ?? '';
    const newOptions: QuestionOption[] = options.map((opt, idx) => {
      const optObj = typeof opt === 'string' ? { text: opt, pinned: false } : { ...opt };
      if (idx === index) {
        return { ...optObj, text: value };
      }
      return optObj;
    });

    let newCorrect = [...(data.correct_answer || [])];
    if (newCorrect.includes(oldVal)) {
      newCorrect = newCorrect.map(c => (c === oldVal ? value : c));
    }
    onChange({ options: newOptions, correct_answer: newCorrect });
  };

  const handleTogglePinned = (index: number) => {
    const current = options[index];
    const optObj = typeof current === 'string' ? { text: current, pinned: false } : { ...current };
    const isCurrentlyPinned = Boolean(optObj.pinned) || isAutoPinnedText(optObj.text || '');

    const newOptions: QuestionOption[] = options.map((opt, idx) => {
      const obj = typeof opt === 'string' ? { text: opt, pinned: false } : { ...opt };
      if (idx === index) {
        return { ...obj, pinned: !isCurrentlyPinned };
      }
      return obj;
    });

    onChange({ options: newOptions });
  };

  const handleAddOption = () => {
    const newOpt: QuestionOption = { text: `Option ${options.length + 1}`, pinned: false };
    const normalizedExisting: QuestionOption[] = options.map(opt =>
      typeof opt === 'string' ? { text: opt, pinned: false } : opt
    );
    onChange({ options: [...normalizedExisting, newOpt] });
  };

  const handleRemoveOption = (index: number) => {
    const current = options[index];
    const removedOpt = typeof current === 'string' ? current : current?.text ?? '';
    const newOptions: QuestionOption[] = options.filter((_, i) => i !== index).map(opt =>
      typeof opt === 'string' ? { text: opt, pinned: false } : opt
    );
    const newCorrect = (data.correct_answer || []).filter(c => c !== removedOpt);
    onChange({ options: newOptions, correct_answer: newCorrect });
  };

  const handleToggleCorrectOption = (optText: string) => {
    if (data.question_type === 'single_choice') {
      onChange({ correct_answer: [optText] });
    } else {
      const correctList = data.correct_answer || [];
      if (correctList.includes(optText)) {
        onChange({ correct_answer: correctList.filter(c => c !== optText) });
      } else {
        onChange({ correct_answer: [...correctList, optText] });
      }
    }
  };

  const isRadio = data.question_type === 'single_choice';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-bold text-ink">Options</span>
        <button 
          type="button"
          onClick={handleAddOption}
          className="text-sm font-bold text-primary hover:text-primary/90 transition-all duration-200 ease-in-out cursor-pointer"
        >
          + Add Option
        </button>
      </div>

      {options.length === 0 && (
        <p className="text-sm text-slate-500 italic">No options added yet. Click &quot;+ Add Option&quot; to add one.</p>
      )}

      {options.map((opt, i) => {
        const optText = typeof opt === 'string' ? opt : opt?.text ?? '';
        const isExplicitPinned = typeof opt === 'object' && opt !== null ? Boolean(opt.pinned) : false;
        const isAutoPinned = isAutoPinnedText(optText);
        const isPinned = isExplicitPinned || isAutoPinned;
        const isCorrect = (data.correct_answer || []).includes(optText);

        return (
          <div 
            key={i} 
            className={`flex items-center gap-3 bg-white p-2 rounded-2xl border transition-all duration-200 ${
              isPinned ? 'border-primary/40 bg-primary/5 shadow-xs' : 'border-slate-200/90 shadow-sm hover:shadow-md hover:border-primary/30'
            }`}
          >
            <input
              type={isRadio ? 'radio' : 'checkbox'}
              name="correct_answer_choice"
              checked={isCorrect}
              onChange={() => handleToggleCorrectOption(optText)}
              className="w-5 h-5 text-primary focus:ring-primary rounded border-slate-300 cursor-pointer ml-1 transition-all duration-200"
              title="Mark as correct answer"
            />
            <input
              type="text"
              value={optText}
              onChange={(e) => handleOptionChange(i, e.target.value)}
              className="flex-1 bg-slate-50/50 focus:bg-white text-ink px-4 py-2.5 border border-transparent focus:border-primary rounded-xl outline-none transition-all duration-200 text-sm font-medium"
              placeholder={`Option ${i + 1}`}
            />
            
            {/* Pinned toggle button */}
            <button
              type="button"
              onClick={() => handleTogglePinned(i)}
              className={`p-2 rounded-xl transition-all duration-200 cursor-pointer flex items-center gap-1 text-xs font-bold ${
                isPinned
                  ? 'bg-primary/15 text-primary ring-1 ring-primary/30 hover:bg-primary/20'
                  : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
              }`}
              title={
                isAutoPinned
                  ? 'Tự động ghim ở cuối (theo nội dung: Tất cả đáp án/Cả A và B)'
                  : isPinned
                  ? 'Ghim ở cuối danh sách (Đã bật)'
                  : 'Ghim ở cuối danh sách (Tắt)'
              }
            >
              <Pin className={`w-4 h-4 ${isPinned ? 'rotate-45 fill-primary' : ''}`} />
              {isPinned && <span className="hidden sm:inline text-[11px]">Pinned</span>}
            </button>

            <button 
              type="button"
              onClick={() => handleRemoveOption(i)}
              className="p-2 text-slate-500 hover:text-danger hover:bg-danger/10 rounded-xl transition-all duration-200 cursor-pointer"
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
