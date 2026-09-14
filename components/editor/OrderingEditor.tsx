'use client';

import React from 'react';
import { ArrowUp, ArrowDown, Trash2 } from 'lucide-react';
import { AnswerEditorData } from '@/lib/types';

interface OrderingEditorProps {
  data: AnswerEditorData;
  onChange: (updates: Partial<AnswerEditorData>) => void;
}

export function OrderingEditor({ data, onChange }: OrderingEditorProps) {
  const handleOrderingItemChange = (index: number, value: string) => {
    const newOptions = [...data.options];
    newOptions[index] = value;
    onChange({ options: newOptions, correct_answer: newOptions });
  };

  const handleAddOrderingItem = () => {
    const newOptions = [...data.options, `Step ${data.options.length + 1}`];
    onChange({ options: newOptions, correct_answer: newOptions });
  };

  const handleRemoveOrderingItem = (index: number) => {
    const newOptions = data.options.filter((_, i) => i !== index);
    onChange({ options: newOptions, correct_answer: newOptions });
  };

  const handleMoveOrderingItem = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= data.options.length) return;
    const newOptions = [...data.options];
    const [moved] = newOptions.splice(index, 1);
    newOptions.splice(targetIndex, 0, moved);
    onChange({ options: newOptions, correct_answer: newOptions });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-1">
        <div>
          <span className="text-sm font-bold text-ink block">Sequence Items (Correct Order)</span>
          <p className="text-xs text-warning font-medium mt-0.5">
            This order IS the correct answer — the player will see these items shuffled.
          </p>
        </div>
        <button 
          type="button"
          onClick={handleAddOrderingItem}
          className="text-sm font-bold text-primary hover:text-primary/90 transition-all duration-200 cursor-pointer"
        >
          + Add Item
        </button>
      </div>
      
      {data.options.length === 0 && (
        <p className="text-sm text-slate-500 italic">No sequence items added yet. Click &quot;+ Add Item&quot; to add one.</p>
      )}
      
      <div className="space-y-3">
        {data.options.map((item, i) => (
          <div key={i} className="flex items-center gap-3 bg-white p-2 sm:p-3 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-primary/30 transition-all duration-200">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0 transition-colors">
              {i + 1}
            </div>
            
            <input
              type="text"
              value={item}
              onChange={(e) => handleOrderingItemChange(i, e.target.value)}
              className="flex-1 bg-slate-50/50 focus:bg-white text-ink px-3 py-2.5 border border-transparent focus:border-primary rounded-xl outline-none transition-all duration-200 text-sm font-medium"
              placeholder={`Step / Item ${i + 1}`}
            />

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleMoveOrderingItem(i, 'up')}
                disabled={i === 0}
                className="p-2 text-slate-500 hover:text-primary hover:bg-primary/10 rounded-xl transition-all duration-200 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                title="Move up"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleMoveOrderingItem(i, 'down')}
                disabled={i === data.options.length - 1}
                className="p-2 text-slate-500 hover:text-primary hover:bg-primary/10 rounded-xl transition-all duration-200 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                title="Move down"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button 
                type="button"
                onClick={() => handleRemoveOrderingItem(i)}
                className="p-2 text-slate-500 hover:text-danger hover:bg-danger/10 rounded-xl transition-all duration-200 cursor-pointer"
                title="Remove item"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
