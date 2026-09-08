'use client';

import React, { useState } from 'react';
import { Plus, X, Eye, EyeOff } from 'lucide-react';
import { HotspotZone, AnswerEditorData } from '@/lib/types';
import { AnswerConfigurationEditor, validateAndFormatQuestion } from '@/components/AnswerConfigurationEditor';
import { QUESTION_TYPES, getDefaultQuestionFormByType } from '@/lib/question-types';
import { CANONICAL_CATEGORIES } from '@/lib/utils/category-theme';
import { ImageDropzone } from '@/components/shared/ImageDropzone';
import { QuestionPreviewDrawer } from '@/components/editor/QuestionPreviewDrawer';

interface AddQuestionModalProps {
  testId?: string;
  availableLevels?: string[];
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
  defaultLevelId,
  defaultCategory = 'Technology Basics',
  isOpen,
  onClose,
  onQuestionAdded,
  isAdmin = false
}: AddQuestionModalProps) {
  const [addingQuestion, setAddingQuestion] = useState(false);
  const [questionError, setQuestionError] = useState('');
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [selectedLevelId, setSelectedLevelId] = useState<string>(() => {
    return defaultLevelId || testId || (availableLevels.length > 0 ? availableLevels[0] : '');
  });

  const effectiveLevelId = selectedLevelId || defaultLevelId || testId || (availableLevels.length > 0 ? availableLevels[0] : '');

  const [form, setForm] = useState({
    question_text: '',
    category: defaultCategory,
    points: 1,
    explanation: '',
    image_url: '',
    required: false,
    question_type: 'single_choice',
    options: ['Option 1', 'Option 2', 'Option 3', 'Option 4'],
    correct_answer: ['Option 1'] as string[],
    statements: ['Statement 1', 'Statement 2'],
    matching_pairs: [
      { sideA: 'Item 1', sideB: 'Match 1' },
      { sideA: 'Item 2', sideB: 'Match 2' }
    ],
    zones: [] as HotspotZone[]
  });

  if (!isOpen) return null;

  const handleTypeChange = (type: string) => {
    setForm(prev => getDefaultQuestionFormByType(type, prev));
  };

  const handleAddQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuestionError('');

    const targetLevel = (isAdmin || !testId) ? (effectiveLevelId || selectedLevelId || testId) : testId;
    if (!targetLevel) {
      setQuestionError('Please select or specify a Level ID.');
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
        ? { ...validation.payload, levelId: targetLevel }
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
          ...getDefaultQuestionFormByType('single_choice')
        });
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

  const showLevelSelector = isAdmin || availableLevels.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-2xs p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className={`bg-white rounded-3xl w-full max-h-[92vh] overflow-hidden shadow-2xl flex flex-col my-4 transition-all duration-300 ${
        showLivePreview ? 'max-w-7xl' : 'max-w-4xl'
      }`}>
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-20">
          <div>
            <h3 className="text-lg sm:text-xl font-black text-[#1E1B4B]">
              {isAdmin || showLevelSelector ? 'Add Question to Level' : 'Add Question to Test'}
            </h3>
            <p className="text-xs text-gray-500 font-medium">
              {isAdmin || showLevelSelector
                ? 'Create a new question and assign it to any quest or assessment level.'
                : 'Configure question prompt, answer criteria, and media assets.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLivePreview(!showLivePreview)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                showLivePreview
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
              title="Toggle Interactive Live Preview"
            >
              {showLivePreview ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{showLivePreview ? 'Live Preview (On)' : 'Live Preview'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Split-Screen when Preview is Active */}
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-gray-200">
          {/* Left Column: Question Editor Form */}
          <form onSubmit={handleAddQuestionSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col">
            {questionError && (
              <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-semibold">
                {questionError}
              </div>
            )}

            {/* Level ID Selector (When available or Admin mode) */}
            {showLevelSelector && (
              <div className="p-4 bg-indigo-50/60 border border-indigo-100 rounded-2xl">
                <label className="block text-xs font-bold uppercase tracking-wider text-indigo-900 mb-1.5">
                  Target Level ID <span className="text-red-500">*</span>
                </label>
                {availableLevels.length > 0 ? (
                  <select
                    value={effectiveLevelId}
                    onChange={(e) => setSelectedLevelId(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-indigo-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 font-medium text-gray-800 outline-none shadow-sm"
                    required
                  >
                    <option value="" disabled>Select a Level ID...</option>
                    {availableLevels.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    placeholder="e.g., level1_gm_1"
                    value={effectiveLevelId}
                    onChange={(e) => setSelectedLevelId(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-indigo-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 font-medium text-gray-800 outline-none shadow-sm"
                    required
                  />
                )}
                <p className="text-[11px] text-indigo-600 mt-1 font-medium">
                  The question will be assigned directly to this level or test.
                </p>
              </div>
            )}

            {/* Question Type Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                Question Type
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {QUESTION_TYPES.map(qt => {
                  const isSelected = form.question_type === qt.id;
                  return (
                    <button
                      key={qt.id}
                      type="button"
                      onClick={() => handleTypeChange(qt.id)}
                      className={`p-2.5 rounded-xl border text-left text-xs font-bold transition-all ${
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
                <select
                  value={form.category}
                  onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  {CANONICAL_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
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

            {/* Drag & Drop Image Upload */}
            <div>
              <ImageDropzone
                value={form.image_url}
                onChange={(url) => setForm(prev => ({ ...prev, image_url: url }))}
                label={
                  form.question_type === 'hotspot'
                    ? 'Hotspot Diagram / Image'
                    : form.question_type === 'svg_coloring'
                    ? 'Coloring Worksheet / Diagram Image'
                    : 'Question Illustration / Diagram (Optional)'
                }
                helperText={
                  form.question_type === 'hotspot'
                    ? 'Upload or drag-and-drop the diagram for hotspot target regions'
                    : form.question_type === 'svg_coloring'
                    ? 'Upload or drag-and-drop a line-art diagram or worksheet'
                    : 'Upload or drag-and-drop an image or diagram to attach to this question'
                }
                required={form.question_type === 'hotspot'}
              />
            </div>

            {/* Explanation */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Explanation (Optional)</label>
              <textarea
                rows={2}
                value={form.explanation}
                onChange={(e) => setForm(prev => ({ ...prev, explanation: e.target.value }))}
                placeholder="Feedback or rationale provided to students upon review..."
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-y"
              />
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
            <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3 sticky bottom-0 bg-white py-2 mt-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={addingQuestion}
                className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 text-sm shadow-md shadow-indigo-100 cursor-pointer"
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

          {/* Right Column: Question Preview Drawer */}
          {showLivePreview && (
            <div className="w-full lg:w-[460px] xl:w-[520px] flex flex-col bg-slate-50 overflow-hidden shrink-0 border-t lg:border-t-0 lg:border-l border-gray-200">
              <QuestionPreviewDrawer
                questionData={form}
                levelId={effectiveLevelId}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
