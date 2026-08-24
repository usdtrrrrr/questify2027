'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Plus, 
  FileQuestion, 
  Trash2, 
  ExternalLink,
  Layers,
  Clock,
  Award,
  BarChart,
  CheckCircle2,
  X
} from 'lucide-react';
import { HotspotZone } from '@/lib/types';
import { AnswerConfigurationEditor, validateAndFormatQuestion } from '@/components/AnswerConfigurationEditor';

const QUESTION_TYPES = [
  { id: 'single_choice', label: 'Single Choice' },
  { id: 'multiple_choice', label: 'Multiple Choice' },
  { id: 'multiple_true_false', label: 'Multiple True / False' },
  { id: 'matching', label: 'Matching' },
  { id: 'ordering', label: 'Ordering' },
  { id: 'hotspot', label: 'Hotspot' }
];

const CANONICAL_CATEGORIES = [
  'General',
  'Collaboration',
  'Communication',
  'Content Creation',
  'Digital Citizenship',
  'Information Management',
  'Safety and Security',
  'Technology Basics'
];

export default function EducatorTestDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const [loading, setLoading] = useState(true);
  const [test, setTest] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [error, setError] = useState('');

  // Add Question Modal / Form State
  const [showAddModal, setShowAddModal] = useState(false);
  const [addingQuestion, setAddingQuestion] = useState(false);
  const [questionError, setQuestionError] = useState('');

  const [newQuestionForm, setNewQuestionForm] = useState({
    question_text: '',
    category: 'Technology Basics',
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

  const fetchTestData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/educator/tests/${id}`);
      const data = await res.json();

      if (res.ok) {
        setTest(data.test);
        setQuestions(data.questions || []);
        if (data.test?.category) {
          setNewQuestionForm(prev => ({ ...prev, category: data.test.category }));
        }
      } else {
        setError(data.error || 'Failed to load test details.');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while loading test details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTestData();
  }, [id]);

  const handleTypeChange = (type: string) => {
    setNewQuestionForm(prev => {
      let opts = prev.options;
      let correct = prev.correct_answer;
      let statements = prev.statements;
      let pairs = prev.matching_pairs;
      let zones = prev.zones;

      if (type === 'single_choice') {
        if (opts.length < 2) opts = ['Option 1', 'Option 2', 'Option 3', 'Option 4'];
        correct = [opts[0]];
      } else if (type === 'multiple_choice') {
        if (opts.length < 2) opts = ['Option 1', 'Option 2', 'Option 3', 'Option 4'];
        correct = [opts[0]];
      } else if (type === 'multiple_true_false') {
        if (statements.length === 0) statements = ['Statement 1', 'Statement 2'];
        correct = statements.map(() => 'true');
      } else if (type === 'matching') {
        if (pairs.length === 0) {
          pairs = [
            { sideA: 'Item 1', sideB: 'Match 1' },
            { sideA: 'Item 2', sideB: 'Match 2' }
          ];
        }
      } else if (type === 'ordering') {
        if (opts.length < 2) opts = ['Step 1', 'Step 2', 'Step 3'];
        correct = opts;
      } else if (type === 'hotspot') {
        if (zones.length === 0) {
          zones = [
            {
              id: `zone_${Date.now()}`,
              label: 'Target 1',
              x: 15,
              y: 15,
              width: 30,
              height: 20,
              isCorrect: true
            }
          ];
        }
      }

      return {
        ...prev,
        question_type: type,
        options: opts,
        correct_answer: correct,
        statements,
        matching_pairs: pairs,
        zones
      };
    });
  };

  const handleTogglePublish = async () => {
    if (!test) return;
    const newStatus = !test.is_published;
    setTest({ ...test, is_published: newStatus });

    try {
      const res = await fetch(`/api/educator/tests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_published: newStatus })
      });
      if (!res.ok) {
        alert('Failed to update published status');
        fetchTestData();
      }
    } catch (err) {
      console.error(err);
      fetchTestData();
    }
  };

  const handleAddQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuestionError('');

    const validation = validateAndFormatQuestion(newQuestionForm);
    if (validation.error || !validation.payload) {
      setQuestionError(validation.error || 'Validation error.');
      return;
    }

    setAddingQuestion(true);

    try {
      const res = await fetch(`/api/educator/tests/${id}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validation.payload)
      });

      const data = await res.json();

      if (res.ok && data.question) {
        setQuestions(prev => [...prev, data.question]);
        setShowAddModal(false);
        // Reset form to clean default
        setNewQuestionForm({
          question_text: '',
          category: test?.category || 'Technology Basics',
          points: 1,
          explanation: '',
          image_url: '',
          required: false,
          question_type: 'single_choice',
          options: ['Option 1', 'Option 2', 'Option 3', 'Option 4'],
          correct_answer: ['Option 1'],
          statements: ['Statement 1', 'Statement 2'],
          matching_pairs: [
            { sideA: 'Item 1', sideB: 'Match 1' },
            { sideA: 'Item 2', sideB: 'Match 2' }
          ],
          zones: []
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

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-gray-500 font-medium">
        <div className="w-6 h-6 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin mr-3"></div>
        Loading test management workspace...
      </div>
    );
  }

  if (error || !test) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded-2xl">
          <h2 className="font-bold text-lg mb-1">Access Restricted or Not Found</h2>
          <p className="text-sm">{error || 'Test could not be loaded.'}</p>
          <Link
            href="/educator"
            className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Educator Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pb-20 space-y-8">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href="/educator"
            className="p-2.5 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-gray-600 shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 text-xs font-black uppercase tracking-wider rounded-md">
                {test.category || 'General'}
              </span>
              <span className="text-xs font-bold text-gray-400 font-mono">
                {test.id}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#1E1B4B] tracking-tight">{test.title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleTogglePublish}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition-colors shadow-sm ${
              test.is_published
                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {test.is_published ? '● Published (Active)' : '○ Draft (Unpublished)'}
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors text-sm shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Question
          </button>
        </div>
      </div>

      {/* Test Overview Metadata Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-2 text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            Questions
          </div>
          <p className="text-2xl font-black text-[#1E1B4B]">{questions.length}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-2 text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">
            <BarChart className="w-4 h-4 text-indigo-600" />
            Difficulty
          </div>
          <p className="text-2xl font-black text-[#1E1B4B]">{test.difficulty || 'Medium'}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-2 text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">
            <Clock className="w-4 h-4 text-indigo-600" />
            Duration
          </div>
          <p className="text-2xl font-black text-[#1E1B4B]">{test.duration || '40m'}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-2 text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">
            <Award className="w-4 h-4 text-indigo-600" />
            Passing Threshold
          </div>
          <p className="text-2xl font-black text-[#1E1B4B]">{test.passing_threshold}%</p>
        </div>
      </div>

      {test.description && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Test Description & Instructions</h3>
          <p className="text-gray-700 text-sm leading-relaxed">{test.description}</p>
        </div>
      )}

      {/* Questions Section */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#1E1B4B]">Test Questions ({questions.length})</h2>
            <p className="text-xs text-gray-500 font-medium">Questions included when students start this assessment level.</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl font-bold text-xs transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Question
          </button>
        </div>

        {questions.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <FileQuestion className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#1E1B4B] mb-1">No questions added yet</h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mb-5 font-medium">
              Click &quot;Add Question&quot; to build questions for this test using single choice, multiple choice, true/false, matching, ordering, or hotspot formats.
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors text-xs shadow-sm"
            >
              <Plus className="w-4 h-4" /> Add First Question
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {questions.map((q, idx) => (
              <div key={q._id || q.id || idx} className="p-6 hover:bg-gray-50/70 transition-colors flex items-start justify-between gap-4">
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-gray-100 text-gray-700 text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[11px] font-bold uppercase tracking-wider rounded-md capitalize">
                      {q.question_type?.replace(/_/g, ' ') || 'Unknown'}
                    </span>
                    <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-[11px] font-semibold rounded-md">
                      {q.category || 'General'}
                    </span>
                    <span className="text-xs text-emerald-600 font-bold">
                      {q.points || 1} {q.points === 1 ? 'pt' : 'pts'}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-gray-900 leading-snug whitespace-pre-line">
                    {q.question_text || q.text}
                  </p>

                  {/* Quick Preview of answers/zones */}
                  {q.question_type === 'single_choice' || q.question_type === 'multiple_choice' ? (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {q.options?.map((opt: string, optIdx: number) => {
                        const isCorrect = Array.isArray(q.correct_answer) 
                          ? q.correct_answer.includes(opt) 
                          : q.correct_answer === opt;
                        return (
                          <span
                            key={optIdx}
                            className={`text-xs px-2 py-0.5 rounded-md ${
                              isCorrect
                                ? 'bg-emerald-50 text-emerald-700 font-bold border border-emerald-200'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {opt}
                          </span>
                        );
                      })}
                    </div>
                  ) : q.question_type === 'hotspot' ? (
                    <p className="text-xs text-indigo-600 font-medium">
                      🎯 Hotspot Canvas: {q.zones?.length || 0} target zones configured
                    </p>
                  ) : q.question_type === 'matching' ? (
                    <p className="text-xs text-indigo-600 font-medium">
                      🔄 Matching: {Array.isArray(q.correct_answer) ? q.correct_answer.length : 0} item pairs
                    </p>
                  ) : q.question_type === 'ordering' ? (
                    <p className="text-xs text-indigo-600 font-medium">
                      🔢 Ordering Sequence: {q.options?.length || 0} steps
                    </p>
                  ) : q.question_type === 'multiple_true_false' ? (
                    <p className="text-xs text-indigo-600 font-medium">
                      ✓/✗ Statements: {q.statements?.length || 0} truth evaluations
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Question Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col my-8">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h3 className="text-xl font-bold text-[#1E1B4B]">Add Question to Test</h3>
                <p className="text-xs text-gray-500 font-medium">Configure question parameters and answer rules.</p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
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

              {/* Question Type Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                  Question Type
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {QUESTION_TYPES.map(qt => {
                    const isSelected = newQuestionForm.question_type === qt.id;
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
                  value={newQuestionForm.question_text}
                  onChange={(e) => setNewQuestionForm(prev => ({ ...prev, question_text: e.target.value }))}
                  placeholder="Enter the prompt or question text..."
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm resize-y"
                />
              </div>

              {/* Category & Points */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Category</label>
                  <select
                    value={newQuestionForm.category}
                    onChange={(e) => setNewQuestionForm(prev => ({ ...prev, category: e.target.value }))}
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
                    value={newQuestionForm.points}
                    onChange={(e) => setNewQuestionForm(prev => ({ ...prev, points: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              {/* Image URL */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Image URL {newQuestionForm.question_type === 'hotspot' && <span className="text-red-500">*(Required for Hotspot)</span>}
                </label>
                <input
                  type="text"
                  value={newQuestionForm.image_url}
                  onChange={(e) => setNewQuestionForm(prev => ({ ...prev, image_url: e.target.value }))}
                  placeholder="https://example.com/question-image.png"
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              {/* Explanation */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Explanation (Optional)</label>
                <textarea
                  rows={2}
                  value={newQuestionForm.explanation}
                  onChange={(e) => setNewQuestionForm(prev => ({ ...prev, explanation: e.target.value }))}
                  placeholder="Feedback or rationale provided to students upon review..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-y"
                />
              </div>

              {/* Reusable Shared Answer Configuration Editor */}
              <div className="p-4 bg-gray-50/70 border border-gray-200 rounded-2xl space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700">Answer Configuration</h4>
                <AnswerConfigurationEditor
                  data={newQuestionForm}
                  onChange={(updates) => setNewQuestionForm(prev => ({ ...prev, ...updates }))}
                />
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3 sticky bottom-0 bg-white py-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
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
                  Save Question to Test
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
