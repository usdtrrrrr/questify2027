'use client';

import React from 'react';
import { ChevronDown, Globe, Tag, X } from 'lucide-react';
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
  tags?: string[];
}

interface QuestionMetadataFormProps {
  formData: QuestionMetadataFormData;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  onTagsChange?: (tags: string[]) => void;
  showBankSharing?: boolean;
}

export function QuestionMetadataForm({ formData, onChange, onTagsChange, showBankSharing = true }: QuestionMetadataFormProps) {
  const { t } = useLanguage();
  const [tagInput, setTagInput] = React.useState('');

  const handleAddTag = (rawTag?: string) => {
    const tagToAdd = (rawTag !== undefined ? rawTag : tagInput).trim();
    if (!tagToAdd || !onTagsChange) return;
    const currentTags = formData.tags || [];
    if (currentTags.some(t => t.toLowerCase() === tagToAdd.toLowerCase())) {
      setTagInput('');
      return;
    }
    onTagsChange([...currentTags, tagToAdd]);
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    if (!onTagsChange) return;
    onTagsChange((formData.tags || []).filter(t => t !== tagToRemove));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddTag();
    }
  };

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

      {/* Tags / Nhãn phân loại */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-bold text-gray-700 flex items-center gap-2">
            <Tag className="w-4 h-4 text-indigo-600" />
            <span>Tags / Thẻ phân loại</span>
          </label>
          <span className="text-xs text-gray-400">
            Dùng để tìm kiếm và lọc trong Question Bank (Nhấn Enter hoặc dấu phẩy để thêm)
          </span>
        </div>

        {onTagsChange ? (
          <>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder="Nhập tag (ví dụ: toan, hinh-hoc, chuong-1, co-ban)..."
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none bg-gray-50 focus:bg-white"
              />
              <button
                type="button"
                onClick={() => handleAddTag()}
                className="px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition-colors shrink-0"
              >
                + Thêm Tag
              </button>
            </div>

            {/* Selected tags */}
            {formData.tags && formData.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {formData.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200/80 rounded-lg text-xs font-semibold"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="w-4 h-4 rounded-full hover:bg-indigo-200/80 flex items-center justify-center text-indigo-500 hover:text-indigo-900 transition-colors ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Quick Suggestions */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2.5 text-xs text-gray-500">
              <span className="font-medium text-gray-400">Gợi ý nhanh:</span>
              {['Toán', 'Tiếng Anh', 'Lý thuyết', 'Thực hành', 'Cơ bản', 'Nâng cao'].map((sug) => {
                const isAdded = formData.tags?.some(t => t.toLowerCase() === sug.toLowerCase());
                if (isAdded) return null;
                return (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => handleAddTag(sug)}
                    className="px-2.5 py-0.5 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors text-xs"
                  >
                    +{sug}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {formData.tags && formData.tags.length > 0 ? (
              formData.tags.map(tag => (
                <span key={tag} className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md text-xs font-medium">
                  #{tag}
                </span>
              ))
            ) : (
              <span className="text-xs text-gray-400 italic">Chưa có tag nào</span>
            )}
          </div>
        )}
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
