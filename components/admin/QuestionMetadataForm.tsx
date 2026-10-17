'use client';

import React from 'react';
import { ChevronDown, Globe, Plus, Tag, X } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { GenerateExplanationButton } from '@/components/shared/GenerateExplanationButton';

import { QuestionOption } from '@/lib/types';
import { QuestionImagePreviewBox } from './QuestionImagePreviewBox';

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
  answerData?: {
    question_type?: string;
    options?: (string | QuestionOption)[];
    correct_answer?: string[];
    statements?: string[];
    matching_pairs?: { sideA: string; sideB: string }[];
    zones?: any[];
  };
  onExplanationGenerated?: (explanation: string) => void;
  onAiError?: (error: string) => void;
}

export function QuestionMetadataForm({
  formData,
  onChange,
  onTagsChange,
  showBankSharing = true,
  answerData,
  onExplanationGenerated,
  onAiError
}: QuestionMetadataFormProps) {
  const { t, locale } = useLanguage();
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

  const quickSuggestions = locale === 'vi'
    ? ['Toán', 'Tiếng Anh', 'Lý thuyết', 'Thực hành', 'Cơ bản', 'Nâng cao']
    : ['Math', 'English', 'Theory', 'Practice', 'Basic', 'Advanced'];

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

      {/* Prominent Tags / Thẻ phân loại Section */}
      <div
        id="question-tags-section"
        className="p-5 bg-gradient-to-br from-indigo-50/70 via-slate-50/50 to-indigo-50/30 border-2 border-indigo-200/80 rounded-2xl shadow-xs transition-all"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <label className="block text-sm font-bold text-slate-800 flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Tag className="w-4 h-4" />
            </div>
            <span>{t('admin.questionTagsLabel', undefined, 'Question Tags')}</span>
            <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-indigo-100 text-indigo-700">
              {formData.tags?.length || 0}
            </span>
          </label>
          <span className="text-xs text-slate-500 leading-snug">
            {t('admin.questionTagsDesc', undefined, 'Used for searching and filtering in Question Bank')}
          </span>
        </div>

        {onTagsChange ? (
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  id="question-tags-input"
                  name="questionTagsInput"
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  placeholder={t('admin.questionTagsPlaceholder', undefined, 'Type a tag (e.g. math, geometry, chapter-1)...')}
                  className="w-full px-4 py-2.5 border border-indigo-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none bg-white text-slate-800 placeholder-slate-400 shadow-2xs"
                />
              </div>
              <button
                type="button"
                id="add-tag-button"
                onClick={() => handleAddTag()}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-2xs shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('admin.addTagBtn', undefined, 'Add Tag')}</span>
              </button>
            </div>

            {/* Active Tags list */}
            {formData.tags && formData.tags.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {formData.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold shadow-2xs group hover:border-indigo-300 transition-colors"
                  >
                    <Tag className="w-3 h-3 text-indigo-500" />
                    <span>#{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                      className="w-4 h-4 rounded-full hover:bg-red-50 hover:text-red-600 flex items-center justify-center text-indigo-400 transition-colors ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic py-1">
                {t('admin.noTagsYet', undefined, 'No tags added yet. Type a tag above or click a suggestion below.')}
              </p>
            )}

            {/* Quick Suggestions */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
              <span className="font-semibold text-slate-500 text-[11px]">{t('admin.quickTagSuggestions', undefined, 'Quick Suggestions:')}</span>
              {quickSuggestions.map((sug) => {
                const isAdded = formData.tags?.some(t => t.toLowerCase() === sug.toLowerCase());
                if (isAdded) return null;
                return (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => handleAddTag(sug)}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 border border-slate-200/80 transition-colors text-xs font-medium cursor-pointer shadow-2xs inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3 text-slate-400" />
                    <span>{sug}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {formData.tags && formData.tags.length > 0 ? (
              formData.tags.map(tag => (
                <span key={tag} className="px-2.5 py-1 bg-white text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold">
                  #{tag}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-400 italic">{t('admin.noTagsYet', undefined, 'No tags')}</span>
            )}
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-bold text-gray-700">Explanation (Optional)</label>
          {onExplanationGenerated && (
            <GenerateExplanationButton
              questionData={{
                question_text: formData.question_text,
                question_type: answerData?.question_type || 'single_choice',
                options: answerData?.options || [],
                correct_answer: answerData?.correct_answer || [],
                statements: answerData?.statements || [],
                matching_pairs: answerData?.matching_pairs || [],
                zones: answerData?.zones || []
              }}
              onGenerated={onExplanationGenerated}
              onError={onAiError}
            />
          )}
        </div>
        <textarea
          name="explanation"
          value={formData.explanation || ''}
          onChange={onChange}
          rows={3}
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-y bg-gray-50 focus:bg-white"
          placeholder="Explain the correct answer..."
        />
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
        <QuestionImagePreviewBox src={formData.image_url} />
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
