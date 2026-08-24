'use client';

import React from 'react';
import { ArrowLeftRight, Trash2 } from 'lucide-react';
import { AnswerEditorData } from '@/components/AnswerConfigurationEditor';

interface MatchingEditorProps {
  data: AnswerEditorData;
  onChange: (updates: Partial<AnswerEditorData>) => void;
}

export function MatchingEditor({ data, onChange }: MatchingEditorProps) {
  const handlePairChange = (index: number, side: 'sideA' | 'sideB', value: string) => {
    const newPairs = [...data.matching_pairs];
    newPairs[index] = { ...newPairs[index], [side]: value };
    onChange({ matching_pairs: newPairs });
  };

  const handleAddPair = () => {
    const newPairs = [
      ...data.matching_pairs,
      { sideA: `Item ${data.matching_pairs.length + 1}`, sideB: `Match ${data.matching_pairs.length + 1}` }
    ];
    onChange({ matching_pairs: newPairs });
  };

  const handleRemovePair = (index: number) => {
    const newPairs = data.matching_pairs.filter((_, i) => i !== index);
    onChange({ matching_pairs: newPairs });
  };

  const handleSwapPair = (index: number) => {
    const newPairs = [...data.matching_pairs];
    const pair = newPairs[index];
    newPairs[index] = { sideA: pair.sideB, sideB: pair.sideA };
    onChange({ matching_pairs: newPairs });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <div>
          <span className="text-sm font-bold text-gray-700 block">Matching Pairs (Side A ↔ Side B)</span>
          <p className="text-xs text-gray-500">Each pair defined here will be the correct match.</p>
        </div>
        <button 
          type="button"
          onClick={handleAddPair}
          className="text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
        >
          + Add Pair
        </button>
      </div>
      {data.matching_pairs.length === 0 && (
        <p className="text-sm text-gray-500 italic">No matching pairs added yet. Click &quot;+ Add Pair&quot; to add one.</p>
      )}
      <div className="space-y-3">
        {data.matching_pairs.map((pair, i) => (
          <div key={i} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
            <span className="font-bold text-xs text-gray-500 w-6 shrink-0">{i + 1}.</span>
            <input
              type="text"
              value={pair.sideA}
              onChange={(e) => handlePairChange(i, 'sideA', e.target.value)}
              className="flex-1 bg-white px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
              placeholder="Side A (e.g. Concept)"
            />
            <button
              type="button"
              onClick={() => handleSwapPair(i)}
              className="p-1.5 self-center text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
              title="Swap Side A and Side B"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={pair.sideB}
              onChange={(e) => handlePairChange(i, 'sideB', e.target.value)}
              className="flex-1 bg-white px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
              placeholder="Side B (e.g. Definition)"
            />
            <button 
              type="button"
              onClick={() => handleRemovePair(i)}
              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors self-center sm:self-auto"
              title="Remove pair"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
