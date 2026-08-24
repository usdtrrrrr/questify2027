'use client';

import React from 'react';
import { ArrowUp, ArrowDown, Trash2 } from 'lucide-react';
import { AnswerEditorData } from '@/components/AnswerConfigurationEditor';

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
          <span className="text-sm font-bold text-gray-700 block">Sequence Items (Correct Order)</span>
          <p className="text-xs text-amber-600 font-medium mt-0.5">
            This order IS the correct answer — the player will see these items shuffled.
          </p>
        </div>
        <button 
          type="button"
          onClick={handleAddOrderingItem}
          className="text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
        >
          + Add Item
        </button>
      </div>
      
      {data.options.length === 0 && (
        <p className="text-sm text-gray-500 italic">No sequence items added yet. Click &quot;+ Add Item&quot; to add one.</p>
      )}
      
      <div className="space-y-3">
        {data.options.map((item, i) => (
          <div key={i} className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 text-xs font-bold shrink-0">
              {i + 1}
            </div>
            
            <input
              type="text"
              value={item}
              onChange={(e) => handleOrderingItemChange(i, e.target.value)}
              className="flex-1 bg-white px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
              placeholder={`Step / Item ${i + 1}`}
            />

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => handleMoveOrderingItem(i, 'up')}
                disabled={i === 0}
                className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-500 rounded-lg transition-colors"
                title="Move up"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleMoveOrderingItem(i, 'down')}
                disabled={i === data.options.length - 1}
                className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-500 rounded-lg transition-colors"
                title="Move down"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button 
                type="button"
                onClick={() => handleRemoveOrderingItem(i)}
                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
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
