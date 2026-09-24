'use client';

/**
 * DragDropClassificationEditor
 * 
 * Authoring interface for drag-and-drop classification questions.
 * Allows educators to configure classification zones (buckets/categories)
 * and draggable items with their assigned correct zone.
 */

import React from 'react';
import { Trash2, ChevronDown } from 'lucide-react';
import { AnswerEditorData } from '@/lib/types';

interface DragDropClassificationEditorProps {
  data: AnswerEditorData;
  onChange: (updates: Partial<AnswerEditorData>) => void;
}

export function DragDropClassificationEditor({ data, onChange }: DragDropClassificationEditorProps) {
  const zones = data.classification_zones || [];
  const items = data.classification_items || [];

  // --- Zones Operations ---
  const handleZoneChange = (index: number, label: string) => {
    const newZones = [...zones];
    newZones[index] = { ...newZones[index], label };
    onChange({ classification_zones: newZones });
  };

  const handleAddZone = () => {
    const newZone = {
      id: `zone_${Date.now()}`,
      label: `Zone ${zones.length + 1}`
    };
    const newZones = [...zones, newZone];
    onChange({ classification_zones: newZones });
  };

  const handleRemoveZone = (index: number) => {
    if (zones.length <= 2) return; // Prevent removing if 2 or fewer zones

    const removedZoneId = zones[index].id;
    const remainingZones = zones.filter((_, i) => i !== index);
    const fallbackZoneId = remainingZones[0]?.id || '';

    // Reassign any item pointing to the removed zone to the first remaining zone
    const updatedItems = items.map(item => {
      if (item.correct_zone === removedZoneId) {
        return { ...item, correct_zone: fallbackZoneId };
      }
      return item;
    });

    onChange({
      classification_zones: remainingZones,
      classification_items: updatedItems
    });
  };

  // --- Items Operations ---
  const handleItemTextChange = (index: number, text: string) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], text };
    onChange({ classification_items: newItems });
  };

  const handleItemZoneChange = (index: number, correct_zone: string) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], correct_zone };
    onChange({ classification_items: newItems });
  };

  const handleAddItem = () => {
    const newItem = {
      id: `item_${Date.now()}`,
      text: `Item ${items.length + 1}`,
      correct_zone: zones[0]?.id || ''
    };
    onChange({ classification_items: [...items, newItem] });
  };

  const handleRemoveItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    onChange({ classification_items: newItems });
  };

  return (
    <div className="space-y-6">
      {/* 1. Zones Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between mb-1">
          <div>
            <span className="text-sm font-bold text-gray-700 block">Zones</span>
            <p className="text-xs text-gray-500">
              Define the classification buckets/categories (minimum 2 zones required).
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddZone}
            className="text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-all duration-200"
          >
            + Add Zone
          </button>
        </div>

        {zones.length === 0 && (
          <p className="text-sm text-gray-500 italic">
            No zones defined yet. Click &quot;+ Add Zone&quot; to add one.
          </p>
        )}

        <div className="space-y-3">
          {zones.map((zone, i) => (
            <div
              key={zone.id}
              className="flex items-center gap-3 bg-white p-2 sm:p-3 rounded-xl border border-gray-200 hover:border-indigo-300 transition-all duration-200"
            >
              <span className="font-bold text-xs text-gray-400 w-6 shrink-0 text-center">
                {i + 1}.
              </span>
              <input
                type="text"
                value={zone.label}
                onChange={(e) => handleZoneChange(i, e.target.value)}
                className="flex-1 bg-white text-ink px-3 py-2.5 border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 rounded-xl outline-none transition-all duration-200 text-sm font-medium"
                placeholder={`Zone label ${i + 1}`}
              />
              <button
                type="button"
                onClick={() => handleRemoveZone(i)}
                disabled={zones.length <= 2}
                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400"
                title={zones.length <= 2 ? 'Minimum 2 zones required' : 'Remove zone'}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Items & Zone Assignment Section */}
      <div className="space-y-3 pt-2 border-t border-gray-200">
        <div className="flex items-center justify-between mb-1">
          <div>
            <span className="text-sm font-bold text-gray-700 block">Items & Zone Assignment</span>
            <p className="text-xs text-gray-500">
              Define the draggable items and select their correct classification zone.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddItem}
            className="text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-all duration-200"
          >
            + Add Item
          </button>
        </div>

        {items.length === 0 && (
          <p className="text-sm text-gray-500 italic">
            No items added yet. Click &quot;+ Add Item&quot; to add one.
          </p>
        )}

        <div className="space-y-3">
          {items.map((item, i) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-white p-2 sm:p-3 rounded-xl border border-gray-200 hover:border-indigo-300 transition-all duration-200"
            >
              <span className="font-bold text-xs text-gray-400 w-6 shrink-0 text-center">
                {i + 1}.
              </span>
              <input
                type="text"
                value={item.text}
                onChange={(e) => handleItemTextChange(i, e.target.value)}
                className="flex-1 bg-white text-ink px-3 py-2.5 border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 rounded-xl outline-none transition-all duration-200 text-sm font-medium"
                placeholder={`Item text ${i + 1}`}
              />
              <div className="flex items-center gap-2 shrink-0">
                <div className="relative">
                  <select
                    value={item.correct_zone}
                    onChange={(e) => handleItemZoneChange(i, e.target.value)}
                    className="appearance-none bg-white text-ink pl-3 pr-8 py-2.5 border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 rounded-xl outline-none transition-all duration-200 text-sm font-medium cursor-pointer"
                  >
                    {zones.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.label || `Zone (${zone.id})`}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveItem(i)}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200"
                  title="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
