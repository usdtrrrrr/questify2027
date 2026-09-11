'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Search, X, Check, Loader2, BookOpen, Layers } from 'lucide-react';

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

  // Fetch questions from Question Bank API when modal is open or filters change
  useEffect(() => {
    if (!isOpen || !testId) return;

    let ignore = false;

    const loadQuestions = async () => {
      setLoading(true);
      setError('');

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

  // Handle import submit
  const handleImportSubmit = async () => {
    if (selectedQuestionIds.length === 0 || importing) return;

    setImporting(true);
    setError('');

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
        throw new Error(data.error || 'Failed to import questions.');
      }

      // Filter questions that were imported to notify parent
      const importedQuestions = questions.filter((q) =>
        selectedQuestionIds.includes(q.id || q._id)
      );

      if (onQuestionsImported) {
        onQuestionsImported(importedQuestions);
      }

      // Reset and close
      handleClose();
    } catch (err: any) {
      console.error('Error importing questions:', err);
      setError(err.message || 'An error occurred during question import.');
    } finally {
      setImporting(false);
    }
  };

  if (!isOpen) return null;

  const visibleIds = questions.map((q) => q.id || q._id);
  const isAllSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedQuestionIds.includes(id));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div className="bg-white rounded-2xl border border-primary/10 max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-ink">Import from Question Bank</h3>
              <p className="text-xs text-gray-500 font-medium mt-0.5">
                Search and attach existing questions from your library to this test.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters & Search Toolbar */}
        <div className="p-6 border-b border-gray-100 space-y-4 bg-paper/50">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions by text or keyword..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-ink placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all shadow-xs"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs font-semibold px-1.5 py-0.5 rounded"
              >
                Clear
              </button>
            )}
          </div>

          {/* Tags Filter Chips */}
          {allTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400 mr-1">
                Tags:
              </span>
              {allTags.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-primary text-white border border-primary shadow-xs'
                        : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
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
                  className="text-xs font-semibold text-primary hover:underline ml-1"
                >
                  Reset tags
                </button>
              )}
            </div>
          )}
        </div>

        {/* Error message */}
        {error && (
          <div className="mx-6 mt-4 p-4 bg-danger/10 border border-danger/20 text-danger rounded-xl text-sm font-semibold flex items-center gap-2">
            <span>{error}</span>
          </div>
        )}

        {/* Selection summary & batch select */}
        <div className="px-6 py-3 bg-white border-b border-gray-100 flex items-center justify-between text-xs font-semibold text-gray-500">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSelectAll}
              disabled={questions.length === 0}
              className="text-primary hover:underline font-bold disabled:opacity-40 disabled:no-underline"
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

        {/* Questions List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-gray-400 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm font-medium">Loading question bank...</p>
            </div>
          ) : questions.length === 0 ? (
            <div className="py-16 text-center text-gray-400 space-y-2">
              <Layers className="w-10 h-10 mx-auto text-gray-300" />
              <p className="text-base font-semibold text-gray-600">No questions found</p>
              <p className="text-xs text-gray-400 max-w-sm mx-auto">
                No matching questions in your library. Try clearing search keywords or filters.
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
                      ? 'bg-primary/5 border-primary/40 shadow-xs'
                      : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50/50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggleQuestion(qId)}
                    className="mt-1 w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary focus:ring-2 cursor-pointer"
                  />

                  <div className="flex-1 min-w-0 space-y-2">
                    <p className="text-sm font-semibold text-ink leading-snug">
                      {q.question_text || 'Untitled Question'}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {/* Question Type Badge */}
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700">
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
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-gray-50 border border-gray-200 text-gray-600">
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

        {/* Modal Footer */}
        <div className="p-6 border-t border-gray-100 bg-white flex items-center justify-between sticky bottom-0 z-10">
          <button
            type="button"
            onClick={handleClose}
            disabled={importing}
            className="px-4 py-2.5 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-xl text-sm font-semibold transition-all cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleImportSubmit}
            disabled={selectedQuestionIds.length === 0 || importing}
            className="px-5 py-2.5 bg-primary text-white font-semibold rounded-xl text-sm transition-all shadow-md shadow-primary/20 hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer"
          >
            {importing && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {importing
                ? 'Importing...'
                : `Import Selected (${selectedQuestionIds.length})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ImportQuestionModal;
