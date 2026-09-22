'use client';

import React from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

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
  isSharedToBank?: boolean;
}

interface QuestionMetadataFormProps {
  formData: QuestionMetadataFormData;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  showBankSharing?: boolean;
}

export function QuestionMetadataForm({ formData, onChange, showBankSharing = true }: QuestionMetadataFormProps) {
  const { t } = useLanguage();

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

      <div className="pt-2 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Required Question Switch */}
        <div className="flex items-center gap-3 py-1">
          <label className="relative inline-flex items-center cursor-pointer">
            <input 
              type="checkbox" 
              name="required"
              id="checkbox-question-required"
              checked={!!formData.required}
              onChange={onChange}
              className="sr-only peer" 
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
          </label>
          <span className="text-sm font-bold text-gray-700">Required Question</span>
        </div>

        {/* Global Question Bank Share Toggle (Admin Only) */}
        {showBankSharing && (
          <div className="flex items-start sm:items-center gap-3 p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl max-w-md">
            <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5 sm:mt-0">
              <input 
                type="checkbox" 
                name="isSharedToBank"
                id="toggle-share-to-bank"
                checked={!!formData.isSharedToBank}
                onChange={onChange}
                className="sr-only peer" 
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
            </label>
            <div className="flex flex-col">
              <span className="text-xs sm:text-sm font-bold text-amber-900 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-amber-600" />
                {t('admin.shareToBankLabel', undefined, 'Chia sẻ vào Question Bank chung')}
              </span>
              <span className="text-[11px] text-amber-700 leading-snug mt-0.5">
                {t('admin.shareToBankDesc', undefined, 'Khi bật, câu hỏi sẽ hiển thị cho mọi giáo viên để import vào đề thi.')}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
