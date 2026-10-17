'use client';

import React, { useState } from 'react';
import { Plus, X, ChevronDown, Tag } from 'lucide-react';
import { HotspotZone, AnswerEditorData, QuestionOption } from '@/lib/types';
import { AnswerConfigurationEditor, validateAndFormatQuestion } from '@/components/AnswerConfigurationEditor';
import { QUESTION_TYPES, getDefaultQuestionFormByType } from '@/lib/question-types';
import { CANONICAL_CATEGORIES } from '@/lib/utils/category-theme';
import { GenerateExplanationButton } from '@/components/shared/GenerateExplanationButton';
import { QuestionImagePreviewBox } from '@/components/admin/QuestionImagePreviewBox';

interface AddQuestionModalProps {
  testId?: string;
  availableLevels?: string[];
  testOptions?: Array<{ id: string; title: string }>;
  defaultLevelId?: string;
  defaultCategory?: string;
  isOpen: boolean;
  onClose: () => void;
  onQuestionAdded: (question: any) => void;
  isAdmin?: boolean;
}

export function AddQuestionModal({
  testId,
  availableLevels = [],
  testOptions = [],
  defaultLevelId,
  defaultCategory = 'Technology Basics',
  isOpen,
  onClose,
  onQuestionAdded,
  isAdmin = false
}: AddQuestionModalProps) {
  const [addingQuestion, setAddingQuestion] = useState(false);
  const [questionError, setQuestionError] = useState('');
  const [selectedLevelId, setSelectedLevelId] = useState<string>(() => {
    return defaultLevelId || testId || (testOptions.length > 0 ? testOptions[0].id : (availableLevels.length > 0 ? availableLevels[0] : ''));
  });

  const effectiveLevelId = selectedLevelId || defaultLevelId || testId || (testOptions.length > 0 ? testOptions[0].id : (availableLevels.length > 0 ? availableLevels[0] : ''));

  const [form, setForm] = useState({
    question_text: '',
    category: defaultCategory,
    points: 1,
    explanation: '',
    image_url: '',
    required: false,
    tags: [] as string[],
    question_type: 'single_choice',
    options: [
      { text: 'Option 1', pinned: false },
      { text: 'Option 2', pinned: false },
      { text: 'Option 3', pinned: false },
      { text: 'Option 4', pinned: false }
    ] as QuestionOption[],
    correct_answer: ['Option 1'] as string[],
    statements: ['Statement 1', 'Statement 2'],
    matching_pairs: [
      { sideA: 'Item 1', sideB: 'Match 1' },
      { sideA: 'Item 2', sideB: 'Match 2' }
    ],
    zones: [] as HotspotZone[]
  });

  const [tagInput, setTagInput] = useState('');

  const handleAddTag = (rawTag?: string) => {
    const tagToAdd = (rawTag !== undefined ? rawTag : tagInput).trim();
    if (!tagToAdd) return;
    setForm(prev => {
      const currentTags = prev.tags || [];
      if (currentTags.some(t => t.toLowerCase() === tagToAdd.toLowerCase())) {
        return prev;
      }
      return { ...prev, tags: [...currentTags, tagToAdd] };
    });
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setForm(prev => ({
      ...prev,
      tags: (prev.tags || []).filter(t => t !== tagToRemove)
    }));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddTag();
    }
  };

  if (!isOpen) return null;

  const handleTypeChange = (type: string) => {
    setForm(prev => getDefaultQuestionFormByType(type, prev));
  };

  const handleAddQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuestionError('');

    const targetLevel = (isAdmin || !testId) ? (effectiveLevelId || selectedLevelId || testId) : testId;
    if (!targetLevel) {
      setQuestionError('Please select or specify a Target Test ID.');
      return;
    }

    const validation = validateAndFormatQuestion(form);
    if (validation.error || !validation.payload) {
      setQuestionError(validation.error || 'Validation error.');
      return;
    }

    setAddingQuestion(true);

    try {
      const url = (isAdmin || !testId)
        ? '/api/admin/questions'
        : `/api/educator/tests/${testId}/questions`;

      const payload = (isAdmin || !testId)
        ? { ...validation.payload, testId: targetLevel }
        : validation.payload;

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (res.ok && data.question) {
        onQuestionAdded(data.question);
        onClose();
        // Reset form
        setForm({
          question_text: '',
          category: defaultCategory,
          points: 1,
          explanation: '',
          image_url: '',
          required: false,
          tags: [],
          ...getDefaultQuestionFormByType('single_choice')
        });
        setTagInput('');
      } else {
        setQuestionError(data.error || 'Failed to add question.');
      }
    } catch (err) {
      console.error(err);
      setQuestionError('An error occurred while saving the question.');
    } finally {
      setAddingQuestion(false);
    }
  };

  const showLevelSelector = isAdmin || availableLevels.length > 0 || testOptions.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col my-8">
        {/* Modal Header */}
        <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h3 className="text-xl font-bold text-[#1E1B4B]">
              Add Question to Test
            </h3>
            <p className="text-xs text-gray-500 font-medium">
              Create a new question and assign it to an assessment test or question bank.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body Form */}
        <form onSubmit={handleAddQuestionSubmit} className="p-6 space-y-6 flex-1">
          {questionError && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-semibold">
              {questionError}
            </div>
          )}

          {/* Test ID Selector (When available or Admin mode) */}
          {showLevelSelector && (
            <div className="p-4 bg-indigo-50/60 border border-indigo-100 rounded-2xl">
              <label className="block text-xs font-bold uppercase tracking-wider text-indigo-900 mb-1.5">
                Target Test / Assessment <span className="text-red-500">*</span>
              </label>
              {testOptions.length > 0 ? (
                <div className="relative">
                  <select
                    value={effectiveLevelId}
                    onChange={(e) => setSelectedLevelId(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 border border-indigo-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 font-medium text-gray-800 outline-none shadow-sm appearance-none cursor-pointer"
                    required
                  >
                    <option value="" disabled>Select a Test...</option>
                    {testOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-indigo-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              ) : availableLevels.length > 0 ? (
                <div className="relative">
                  <select
                    value={effectiveLevelId}
                    onChange={(e) => setSelectedLevelId(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 border border-indigo-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 font-medium text-gray-800 outline-none shadow-sm appearance-none cursor-pointer"
                    required
                  >
                    <option value="" disabled>Select a Test ID...</option>
                    {availableLevels.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-indigo-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              ) : (
                <input
                  type="text"
                  placeholder="e.g., test_1 or level1_gm_1"
                  value={effectiveLevelId}
                  onChange={(e) => setSelectedLevelId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-indigo-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 font-medium text-gray-800 outline-none shadow-sm"
                  required
                />
              )}
              <p className="text-[11px] text-indigo-600 mt-1 font-medium">
                The question will be assigned directly to this test.
              </p>
            </div>
          )}

          {/* Question Type Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
              Question Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {QUESTION_TYPES.map(qt => {
                const isSelected = form.question_type === qt.id;
                return (
                  <button
                    key={qt.id}
                    type="button"
                    onClick={() => handleTypeChange(qt.id)}
                    className={`p-3 rounded-xl border text-left text-xs font-bold transition-all ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-200'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white'
                    }`}
                  >
                    {qt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question Text */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">
              Question Text <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={form.question_text}
              onChange={(e) => setForm(prev => ({ ...prev, question_text: e.target.value }))}
              placeholder="Enter the prompt or question text..."
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm resize-y"
            />
          </div>

          {/* Category & Points */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Category</label>
              <div className="relative">
                <select
                  value={form.category}
                  onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full px-3 py-2 pr-9 border border-gray-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none appearance-none cursor-pointer"
                >
                  {CANONICAL_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Points</label>
              <input
                type="number"
                min="1"
                value={form.points}
                onChange={(e) => setForm(prev => ({ ...prev, points: Number(e.target.value) }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>

          {/* Image URL */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Image URL {form.question_type === 'hotspot' && <span className="text-red-500">*(Required for Hotspot)</span>}
            </label>
            <input
              type="text"
              value={form.image_url}
              onChange={(e) => setForm(prev => ({ ...prev, image_url: e.target.value }))}
              placeholder="https://example.com/question-image.png"
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            <QuestionImagePreviewBox src={form.image_url} />
          </div>

          {/* Explanation */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-gray-700">Explanation (Optional)</label>
              <GenerateExplanationButton
                questionData={{
                  question_text: form.question_text,
                  question_type: form.question_type,
                  options: form.options,
                  correct_answer: form.correct_answer,
                  statements: form.statements,
                  matching_pairs: form.matching_pairs,
                  zones: form.zones
                }}
                onGenerated={(exp) => setForm(prev => ({ ...prev, explanation: exp }))}
                onError={(err) => setQuestionError(err)}
              />
            </div>
            <textarea
              rows={2}
              value={form.explanation}
              onChange={(e) => setForm(prev => ({ ...prev, explanation: e.target.value }))}
              placeholder="Feedback or rationale provided to students upon review..."
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-y"
            />
          </div>

          {/* Tags / Thẻ phân loại */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-gray-700 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-indigo-600" />
                <span>Tags / Thẻ phân loại</span>
              </label>
              <span className="text-[11px] text-gray-400">
                Nhấn Enter hoặc dấu phẩy để thêm thẻ
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder="Ví dụ: toan, hinh-hoc, chuong-1, co-ban..."
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <button
                type="button"
                onClick={() => handleAddTag()}
                className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition-colors shrink-0"
              >
                + Thêm Tag
              </button>
            </div>

            {/* Selected tags */}
            {form.tags && form.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {form.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200/80 rounded-lg text-xs font-semibold"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="w-3.5 h-3.5 rounded-full hover:bg-indigo-200/80 flex items-center justify-center text-indigo-500 hover:text-indigo-900 transition-colors ml-0.5"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Quick tag suggestions */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[11px] text-gray-500">
              <span className="font-medium text-gray-400">Gợi ý nhanh:</span>
              {['Toán', 'Tiếng Anh', 'Lý thuyết', 'Thực hành', 'Cơ bản', 'Nâng cao'].map((sug) => {
                const isAdded = form.tags?.some(t => t.toLowerCase() === sug.toLowerCase());
                if (isAdded) return null;
                return (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => handleAddTag(sug)}
                    className="px-2 py-0.5 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors text-[11px]"
                  >
                    +{sug}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reusable Shared Answer Configuration Editor */}
          <div className="p-4 bg-gray-50/70 border border-gray-200 rounded-2xl space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700">Answer Configuration</h4>
            <AnswerConfigurationEditor
              data={form as AnswerEditorData}
              onChange={(updates) => setForm(prev => ({ ...prev, ...updates }))}
            />
          </div>

          {/* Modal Footer */}
          <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3 sticky bottom-0 bg-white py-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addingQuestion}
              className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 text-sm shadow-sm"
            >
              {addingQuestion ? (
                <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
              ) : (
                <Plus className="w-4 h-4" />
              )}
              {isAdmin || showLevelSelector ? 'Save Question to Level' : 'Save Question to Test'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
