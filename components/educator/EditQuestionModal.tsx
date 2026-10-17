'use client';

import React, { useState, useEffect } from 'react';
import { X, ChevronDown, Tag, Plus, Save } from 'lucide-react';
import { HotspotZone, AnswerEditorData, QuestionOption } from '@/lib/types';
import { AnswerConfigurationEditor, validateAndFormatQuestion } from '@/components/AnswerConfigurationEditor';
import { QUESTION_TYPES, getDefaultQuestionFormByType } from '@/lib/question-types';
import { CANONICAL_CATEGORIES } from '@/lib/utils/category-theme';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { GenerateExplanationButton } from '@/components/shared/GenerateExplanationButton';
import { QuestionImagePreviewBox } from '@/components/admin/QuestionImagePreviewBox';

interface EditQuestionModalProps {
  isOpen: boolean;
  question: any | null;
  testId: string;
  onClose: () => void;
  onQuestionUpdated: (updatedQuestion: any) => void;
}

export function EditQuestionModal({
  isOpen,
  question,
  testId,
  onClose,
  onQuestionUpdated
}: EditQuestionModalProps) {
  const { t, locale } = useLanguage();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [tagInput, setTagInput] = useState('');

  const [form, setForm] = useState({
    question_text: '',
    category: 'Technology Basics',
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
    correct_answer: ['Option 1'] as any,
    statements: ['Statement 1', 'Statement 2'],
    matching_pairs: [
      { sideA: 'Item 1', sideB: 'Match 1' },
      { sideA: 'Item 2', sideB: 'Match 2' }
    ],
    zones: [] as HotspotZone[]
  });

  useEffect(() => {
    if (question && isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError('');
      setTagInput('');
      const rawOpts = Array.isArray(question.options) ? question.options : ['Option 1', 'Option 2', 'Option 3', 'Option 4'];
      const normalizedOpts: QuestionOption[] = rawOpts.map((opt: any) => {
        if (typeof opt === 'string') {
          return { text: opt, pinned: false };
        }
        return {
          id: opt?.id,
          text: String(opt?.text ?? ''),
          pinned: Boolean(opt?.pinned)
        };
      });

      setForm({
        question_text: question.question_text || question.text || '',
        category: question.category || 'Technology Basics',
        points: typeof question.points === 'number' ? question.points : 1,
        explanation: question.explanation || '',
        image_url: question.image_url || '',
        required: !!question.required,
        tags: Array.isArray(question.tags) ? [...question.tags] : [],
        question_type: question.question_type || question.type || 'single_choice',
        options: normalizedOpts,
        correct_answer: question.correct_answer !== undefined ? question.correct_answer : ['Option 1'],
        statements: Array.isArray(question.statements) ? [...question.statements] : ['Statement 1', 'Statement 2'],
        matching_pairs: Array.isArray(question.matching_pairs) ? [...question.matching_pairs] : [
          { sideA: 'Item 1', sideB: 'Match 1' },
          { sideA: 'Item 2', sideB: 'Match 2' }
        ],
        zones: Array.isArray(question.zones) ? [...question.zones] : []
      });
    }
  }, [question, isOpen]);

  if (!isOpen || !question) return null;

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

  const handleTypeChange = (newType: string) => {
    setForm(prev => getDefaultQuestionFormByType(newType, prev));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const validation = validateAndFormatQuestion(form);
    if (validation.error || !validation.payload) {
      setError(validation.error || 'Validation error.');
      return;
    }

    setSaving(true);

    const questionIdentifier = question._id || question.id;

    try {
      // Direct call to educator question route
      const res = await fetch(`/api/educator/tests/${testId}/questions/${questionIdentifier}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validation.payload)
      });

      const data = await res.json();

      if (!res.ok) {
        // Fallback to admin/questions endpoint if available
        const fallbackRes = await fetch(`/api/admin/questions/${questionIdentifier}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(validation.payload)
        });

        if (fallbackRes.ok) {
          const fallbackData = await fallbackRes.json();
          onQuestionUpdated({
            ...question,
            ...validation.payload,
            ...(fallbackData.question || {})
          });
          onClose();
          return;
        }

        setError(data.error || 'Failed to update question.');
        return;
      }

      onQuestionUpdated(data.question || {
        ...question,
        ...validation.payload
      });
      onClose();
    } catch (err: any) {
      console.error('Error saving question edits:', err);
      setError(err?.message || 'Network error occurred while saving question.');
    } finally {
      setSaving(false);
    }
  };

  const quickSuggestions = locale === 'vi'
    ? ['Toán', 'Tiếng Anh', 'Lý thuyết', 'Thực hành', 'Cơ bản', 'Nâng cao']
    : ['Math', 'English', 'Theory', 'Practice', 'Basic', 'Advanced'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-white">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              {t('educator.editQuestionModalTitle', undefined, 'Edit Question')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('educator.editQuestionModalSubtitle', undefined, 'Update question content, answer options, points, tags, and explanations.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {/* Type & Category Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Question Type
              </label>
              <div className="relative">
                <select
                  value={form.question_type}
                  onChange={(e) => handleTypeChange(e.target.value)}
                  className="w-full appearance-none px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-primary focus:bg-white outline-none cursor-pointer pr-10"
                >
                  {QUESTION_TYPES.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Category
              </label>
              <div className="relative">
                <select
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  className="w-full appearance-none px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-primary focus:bg-white outline-none cursor-pointer pr-10"
                >
                  {CANONICAL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Points
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={form.points}
                onChange={(e) => setForm((prev) => ({ ...prev, points: parseInt(e.target.value) || 1 }))}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-primary focus:bg-white outline-none"
              />
            </div>
          </div>

          {/* Question Text */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Question Prompt / Text <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={form.question_text}
              onChange={(e) => setForm((prev) => ({ ...prev, question_text: e.target.value }))}
              placeholder="Enter your question prompt here..."
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:ring-2 focus:ring-primary focus:bg-white outline-none resize-y"
            />
          </div>

          {/* Tags Section */}
          <div className="p-4 bg-indigo-50/50 border border-indigo-200/80 rounded-2xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-indigo-600" />
                <span>Question Tags</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-indigo-100 text-indigo-700">
                  {form.tags?.length || 0}
                </span>
              </label>
              <span className="text-[11px] text-slate-500">
                Press Enter or comma to add tag
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder="Type tag (e.g. math, algebra, chapter-2)..."
                className="flex-1 px-3.5 py-2 bg-white border border-indigo-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-400"
              />
              <button
                type="button"
                onClick={() => handleAddTag()}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Tag</span>
              </button>
            </div>

            {/* Tags Pills */}
            {form.tags && form.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {form.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-white text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold shadow-2xs"
                  >
                    <span>#{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                      className="w-3.5 h-3.5 rounded-full hover:bg-red-50 hover:text-red-600 flex items-center justify-center text-indigo-400 transition-colors ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Quick tag suggestions */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
              <span className="font-semibold text-slate-500">Quick:</span>
              {quickSuggestions.map((sug) => {
                const isAdded = form.tags?.some((t) => t.toLowerCase() === sug.toLowerCase());
                if (isAdded) return null;
                return (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => handleAddTag(sug)}
                    className="px-2 py-0.5 rounded-md bg-white hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 border border-slate-200 transition-colors text-xs font-medium cursor-pointer"
                  >
                    +{sug}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Answer Configuration Editor */}
          <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
              Answer Configuration & Correct Solution
            </h3>
            <AnswerConfigurationEditor
              data={form as AnswerEditorData}
              onChange={(updatedData) => setForm((prev) => ({ ...prev, ...updatedData }))}
            />
          </div>

          {/* Explanation */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Explanation (Shown during review / train mode)
              </label>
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
                onGenerated={(exp) => setForm((prev) => ({ ...prev, explanation: exp }))}
                onError={(err) => setError(err)}
              />
            </div>
            <textarea
              rows={2}
              value={form.explanation}
              onChange={(e) => setForm((prev) => ({ ...prev, explanation: e.target.value }))}
              placeholder="Explain why the solution is correct..."
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:ring-2 focus:ring-primary focus:bg-white outline-none resize-y"
            />
          </div>

          {/* Image URL (Optional) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Image URL (Optional, required for Hotspot)
            </label>
            <input
              type="text"
              value={form.image_url}
              onChange={(e) => setForm((prev) => ({ ...prev, image_url: e.target.value }))}
              placeholder="https://example.com/diagram.png"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:ring-2 focus:ring-primary focus:bg-white outline-none"
            />
            <QuestionImagePreviewBox src={form.image_url} />
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-sm transition-colors cursor-pointer"
            >
              {t('educator.cancelBtn', undefined, 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl text-sm transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>
                {saving
                  ? t('educator.savingQuestion', undefined, 'Saving...')
                  : t('educator.saveQuestionChanges', undefined, 'Save Changes')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
