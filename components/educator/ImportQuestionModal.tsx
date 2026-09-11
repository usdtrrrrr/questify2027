'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Search, X, Check, Loader2, BookOpen, Layers, Save, CheckCircle2 } from 'lucide-react';

export interface ImportQuestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  testId: string;
  onQuestionsImported?: (questions: any) => void;
}

export function ImportQuestionModal({
  isOpen,
  onClose,
  testId,
  onQuestionsImported
}: ImportQuestionModalProps) {
  const [search, setSearch] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Fetch questions from Question Bank API when modal is open or filters change
  useEffect(() => {
    if (!isOpen || !testId) return;

    let ignore = false;

    const loadQuestions = async () => {
      setLoading(true);
      setError('');
      setSuccessMessage('');

      try {
        const params = new URLSearchParams();
        if (search.trim()) {
          params.set('search', search.trim());
        }
        if (selectedTags.length > 0) {
          params.set('tags', selectedTags.join(','));
        }

        const queryString = params.toString();
        const url = `/api/educator/tests/${testId}/question-bank${queryString ? `?${queryString}` : ''}`;

        const res = await fetch(url);
        const data = await res.json();

        if (!ignore) {
          if (!res.ok) {
            throw new Error(data.error || 'Failed to load questions from bank.');
          }
          setQuestions(Array.isArray(data.questions) ? data.questions : []);
        }
      } catch (err: any) {
        if (!ignore) {
          console.error('Error fetching question bank:', err);
          setError(err.message || 'An error occurred while loading question bank.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadQuestions();

    return () => {
      ignore = true;
    };
  }, [isOpen, testId, search, selectedTags]);

  // Reset internal states when modal closes
  const handleClose = () => {
    setSearch('');
    setSelectedTags([]);
    setSelectedQuestionIds([]);
    setError('');
    setSuccessMessage('');
    onClose();
  };

  // Compute all available tags dynamically from questions
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    questions.forEach((q) => {
      if (Array.isArray(q.tags)) {
        q.tags.forEach((tag: string) => {
          if (tag && typeof tag === 'string' && tag.trim()) {
            tagSet.add(tag.trim());
          }
        });
      }
    });
    // Ensure selected tags remain visible so user can unselect them
    selectedTags.forEach((t) => {
      if (t) tagSet.add(t);
    });
    return Array.from(tagSet);
  }, [questions, selectedTags]);

  // Toggle tag selection
  const handleToggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  // Toggle single question selection
  const handleToggleQuestion = (id: string) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Toggle select all visible questions
  const handleSelectAll = () => {
    const visibleIds = questions.map((q) => q.id || q._id);
    const allSelected = visibleIds.every((id) => selectedQuestionIds.includes(id));

    if (allSelected) {
      setSelectedQuestionIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedQuestionIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  // Handle Save / Import submit
  const handleImportSubmit = async () => {
    if (selectedQuestionIds.length === 0 || importing) return;

    setImporting(true);
    setError('');
    setSuccessMessage('');

    try {
      const res = await fetch(`/api/educator/tests/${testId}/import-questions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          questionIds: selectedQuestionIds
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to save questions to test.');
      }

      // Filter questions that were imported to notify parent
      const importedQuestions = questions.filter((q) =>
        selectedQuestionIds.includes(q.id || q._id)
      );

      const count = selectedQuestionIds.length;
      setSuccessMessage(`Successfully saved ${count} question${count > 1 ? 's' : ''} to this test!`);

      if (onQuestionsImported) {
        onQuestionsImported(data.questions || importedQuestions);
      }

      // Reset and close after brief feedback
      setTimeout(() => {
        handleClose();
      }, 700);
    } catch (err: any) {
      console.error('Error saving questions to test:', err);
      setError(err.message || 'An error occurred during question save.');
    } finally {
      setImporting(false);
    }
  };

  if (!isOpen) return null;

  const visibleIds = questions.map((q) => q.id || q._id);
  const isAllSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedQuestionIds.includes(id));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl h-[88vh] max-h-[850px] flex flex-col shadow-2xl overflow-hidden relative">
        {/* Modal Header */}
        <div className="shrink-0 px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white z-20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-ink">Import from Question Bank</h3>
              <p className="text-xs text-slate-500 font-medium">
                Select questions from the bank and save them to this test.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Direct Header Save Button */}
            <button
              type="button"
              id="header-save-questions-btn"
              onClick={handleImportSubmit}
              disabled={selectedQuestionIds.length === 0 || importing}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white font-bold rounded-xl text-xs shadow-sm hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
              title="Save selected questions to this test"
            >
              {importing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>
                {importing
                  ? 'Saving...'
                  : selectedQuestionIds.length > 0
                  ? `Save to Test (${selectedQuestionIds.length})`
                  : 'Save to Test'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filters & Search Toolbar */}
        <div className="shrink-0 px-6 py-3.5 border-b border-slate-100 space-y-3 bg-slate-50/70">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions by text or keyword..."
              className="w-full pl-10 pr-16 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-ink placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all shadow-2xs"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-semibold px-1.5 py-0.5 rounded cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {/* Tags Filter Chips */}
          {allTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                Tags:
              </span>
              {allTags.slice(0, 15).map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-primary text-white border border-primary shadow-2xs'
                        : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3" />}
                    #{tag}
                  </button>
                );
              })}
              {selectedTags.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTags([])}
                  className="text-xs font-semibold text-primary hover:underline ml-1 cursor-pointer"
                >
                  Reset tags
                </button>
              )}
            </div>
          )}
        </div>

        {/* Success Message Banner */}
        {successMessage && (
          <div className="mx-6 mt-3 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 animate-fade-in shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mx-6 mt-3 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2 shrink-0">
            <span>{error}</span>
          </div>
        )}

        {/* Selection summary & batch select */}
        <div className="shrink-0 px-6 py-2.5 bg-white border-b border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-500">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSelectAll}
              disabled={questions.length === 0}
              className="text-primary hover:underline font-bold disabled:opacity-40 disabled:no-underline cursor-pointer"
            >
              {isAllSelected ? 'Deselect All' : 'Select All Visible'}
            </button>
            <span>•</span>
            <span>{questions.length} questions available</span>
          </div>
          <div>
            <span className="text-ink font-bold">{selectedQuestionIds.length}</span> selected
          </div>
        </div>

        {/* Questions List (min-h-0 allows proper flex scrolling without overflowing parent) */}
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-3 bg-slate-50/40">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm font-medium">Loading question bank...</p>
            </div>
          ) : questions.length === 0 ? (
            <div className="py-16 text-center text-slate-400 space-y-2">
              <Layers className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-base font-semibold text-slate-600">No questions found</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                No matching questions in your question bank. Try clearing search keywords or tags.
              </p>
            </div>
          ) : (
            questions.map((q) => {
              const qId = q.id || q._id;
              const isSelected = selectedQuestionIds.includes(qId);

              return (
                <label
                  key={qId}
                  className={`flex items-start gap-3.5 p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-primary/5 border-primary/50 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggleQuestion(qId)}
                    className="mt-1 w-4 h-4 text-primary rounded border-slate-300 focus:ring-primary focus:ring-2 cursor-pointer accent-primary shrink-0"
                  />

                  <div className="flex-1 min-w-0 space-y-2">
                    <p className="text-sm font-semibold text-ink leading-snug">
                      {q.question_text || 'Untitled Question'}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {/* Question Type Badge */}
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
                        {String(q.question_type || 'single_choice').replace(/_/g, ' ')}
                      </span>

                      {/* Category Badge */}
                      {q.category && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-primary/10 text-primary">
                          {q.category}
                        </span>
                      )}

                      {/* Points Badge */}
                      {typeof q.points === 'number' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-50 border border-slate-200 text-slate-600">
                          {q.points} {q.points === 1 ? 'pt' : 'pts'}
                        </span>
                      )}

                      {/* Tags Badges */}
                      {Array.isArray(q.tags) &&
                        q.tags.map((tag: string) => (
                          <span
                            key={tag}
                            className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200"
                          >
                            #{tag}
                          </span>
                        ))}
                    </div>
                  </div>
                </label>
              );
            })
          )}
        </div>

        {/* Modal Footer (Always pinned at bottom with shrink-0) */}
        <div className="shrink-0 p-4 sm:p-5 border-t border-slate-200 bg-white flex items-center justify-between sticky bottom-0 z-20 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={importing}
              className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-sm font-semibold transition-all cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <span className="text-xs text-slate-500 font-medium hidden sm:inline">
              {selectedQuestionIds.length > 0
                ? `${selectedQuestionIds.length} question${selectedQuestionIds.length > 1 ? 's' : ''} selected to save`
                : 'Check boxes above to select questions'}
            </span>
          </div>

          {/* Primary Save Button with distinct ID and explicit "Save to Test" label */}
          <button
            type="button"
            id="save-questions-to-test-btn"
            onClick={handleImportSubmit}
            disabled={selectedQuestionIds.length === 0 || importing}
            className="px-6 py-2.5 bg-primary text-white font-bold rounded-xl text-sm transition-all shadow-md shadow-primary/20 hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer"
            title={selectedQuestionIds.length === 0 ? 'Select questions to save' : 'Save selected questions to test'}
          >
            {importing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>
              {importing
                ? 'Saving to Test...'
                : selectedQuestionIds.length > 0
                ? `Save to Test (${selectedQuestionIds.length})`
                : 'Select Questions to Save'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ImportQuestionModal;
