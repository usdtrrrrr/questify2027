'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';

export const CANONICAL_CATEGORIES = [
  'Collaboration',
  'Communication',
  'Content Creation',
  'Digital Citizenship',
  'Information Management',
  'Safety and Security',
  'Technology Basics'
];

export interface QuestionMetadataFormData {
  question_text: string;
  category: string;
  points: number;
  image_url?: string;
  explanation?: string;
  required?: boolean;
}

interface QuestionMetadataFormProps {
  formData: QuestionMetadataFormData;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
}

export function QuestionMetadataForm({ formData, onChange }: QuestionMetadataFormProps) {
  return (
    <div className="p-6 space-y-6">
      <div>
        <label className="block text-sm font-bold text-gray-700 mb-2">Question Text</label>
        <textarea
          name="question_text"
          value={formData.question_text}
          onChange={onChange}
          rows={4}
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-y bg-gray-50 focus:bg-white"
          placeholder="Enter the question text here..."
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Category</label>
          <div className="relative">
            <select
              name="category"
              value={formData.category}
              onChange={onChange}
              className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all bg-gray-50 focus:bg-white appearance-none cursor-pointer"
            >
              <option value="">Select a Category</option>
              {CANONICAL_CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Points</label>
          <input
            type="number"
            name="points"
            min="0"
            value={formData.points}
            onChange={onChange}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all bg-gray-50 focus:bg-white"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-2">Image URL (Optional, required for Hotspot)</label>
        <input
          type="text"
          name="image_url"
          value={formData.image_url || ''}
          onChange={onChange}
          placeholder="https://example.com/image.png"
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all bg-gray-50 focus:bg-white"
        />
      </div>

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-2">Explanation (Optional)</label>
        <textarea
          name="explanation"
          value={formData.explanation || ''}
          onChange={onChange}
          rows={3}
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-y bg-gray-50 focus:bg-white"
          placeholder="Explain the correct answer..."
        />
      </div>

      <div className="flex items-center gap-3 py-2">
        <label className="relative inline-flex items-center cursor-pointer">
          <input 
            type="checkbox" 
            name="required"
            checked={!!formData.required}
            onChange={onChange}
            className="sr-only peer" 
          />
          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
        </label>
        <span className="text-sm font-bold text-gray-700">Required Question</span>
      </div>
    </div>
  );
}
