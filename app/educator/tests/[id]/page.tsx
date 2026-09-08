'use client';

import { useState, use } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Plus, 
  FileQuestion, 
  Layers, 
  Clock, 
  Award, 
  BarChart,
  Shield,
  Activity,
  Download,
  Upload,
  FileSpreadsheet,
  FileCode
} from 'lucide-react';
import { useEducatorTest } from '@/hooks/useEducatorTest';
import { AddQuestionModal } from '@/components/educator/AddQuestionModal';
import { ManageAccessModal } from '@/components/shared/ManageAccessModal';
import { TestStatisticsView } from '@/components/educator/TestStatisticsView';
import { BulkQuestionImportModal } from '@/components/educator/BulkQuestionImportModal';
import { downloadQuestionsAsCSV } from '@/lib/import-export/question-csv';
import { downloadQuestionsAsJSON } from '@/lib/import-export/question-json';

export default function EducatorTestDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { loading, test, questions, stats, error, togglePublish, toggleMode, addQuestionToList, updateAllowedUsers } = useEducatorTest(id);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkImportModal, setShowBulkImportModal] = useState(false);
  const [showAccessModal, setShowAccessModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'stats' | 'questions'>('stats');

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
            onClick={() => setShowAccessModal(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white border border-indigo-200 text-[#4F46E5] hover:bg-indigo-50 font-bold rounded-xl transition-colors text-xs shadow-sm"
          >
            <Shield className="w-4 h-4 text-[#4F46E5]" />
            Manage Access {Array.isArray(test.allowedUsers) && test.allowedUsers.length > 0 && `(${test.allowedUsers.length})`}
          </button>

          <button
            onClick={togglePublish}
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

      {/* Primary Tab Switcher */}
      <div className="flex items-center gap-2 p-1.5 bg-gray-100/80 rounded-2xl w-fit border border-gray-200">
        <button
          onClick={() => setActiveTab('stats')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-xs transition-all ${
            activeTab === 'stats'
              ? 'bg-white text-indigo-950 shadow-xs'
              : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <Activity className="w-4 h-4 text-indigo-600" />
          <span>Test Statistics & Analytics</span>
          {stats && stats.totalAttempts > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-black border border-indigo-200">
              {stats.totalAttempts} {stats.totalAttempts === 1 ? 'attempt' : 'attempts'}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('questions')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-xs transition-all ${
            activeTab === 'questions'
              ? 'bg-white text-indigo-950 shadow-xs'
              : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <Layers className="w-4 h-4 text-indigo-600" />
          <span>Question Bank & Settings</span>
          <span className="px-2 py-0.5 rounded-full bg-gray-200/80 text-gray-700 text-[10px] font-black">
            {questions.length}
          </span>
        </button>
      </div>

      {activeTab === 'stats' ? (
        <TestStatisticsView test={test} questions={questions} stats={stats} />
      ) : (
        <div className="space-y-8">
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

          {/* Allowed Modes Configuration */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[#1E1B4B]">Allowed Modes</h3>
              <p className="text-xs text-gray-500 mt-0.5">Control whether students can practice in Train Mode, take formal Test Mode assessments, or both.</p>
            </div>
            <div className="flex items-center gap-6" id="allowed-modes-educator-group">
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold text-gray-700 select-none">
                <input
                  type="checkbox"
                  id="educator-train-mode-checkbox"
                  checked={(test.allowedModes || ['test']).includes('train')}
                  onChange={() => toggleMode('train')}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-gray-300 cursor-pointer accent-indigo-600"
                />
                <span>Train Mode</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold text-gray-700 select-none">
                <input
                  type="checkbox"
                  id="educator-test-mode-checkbox"
                  checked={(test.allowedModes || ['test']).includes('test')}
                  onChange={() => toggleMode('test')}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-gray-300 cursor-pointer accent-indigo-600"
                />
                <span>Test Mode</span>
              </label>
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
            <div className="p-6 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#1E1B4B]">Test Questions ({questions.length})</h2>
                <p className="text-xs text-gray-500 font-medium">Questions included when students start this assessment level.</p>
              </div>
              <div className="flex items-center flex-wrap gap-2">
                {questions.length > 0 && (
                  <div className="flex items-center gap-1 border border-gray-200 rounded-xl p-0.5 bg-gray-50">
                    <button
                      type="button"
                      onClick={() => downloadQuestionsAsCSV(questions, `test-${test.title || id}-questions.csv`)}
                      className="flex items-center gap-1 px-2.5 py-1.5 hover:bg-white text-gray-700 rounded-lg text-xs font-bold transition-all"
                      title="Export Questions as CSV"
                    >
                      <Download className="w-3.5 h-3.5 text-gray-500" />
                      <span>CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadQuestionsAsJSON(questions, `test-${test.title || id}-questions.json`)}
                      className="flex items-center gap-1 px-2.5 py-1.5 hover:bg-white text-gray-700 rounded-lg text-xs font-bold transition-all"
                      title="Export Questions as JSON"
                    >
                      <FileCode className="w-3.5 h-3.5 text-gray-500" />
                      <span>JSON</span>
                    </button>
                  </div>
                )}
                <button
                  onClick={() => setShowBulkImportModal(true)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                  title="Import Questions via CSV or JSON file"
                >
                  <Upload className="w-4 h-4" /> Bulk Import
                </button>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs transition-colors shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Question
                </button>
              </div>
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
                      ) : q.question_type === 'multiple_true_false' || q.question_type === 'matrix_choice' ? (
                        <p className="text-xs text-indigo-600 font-medium">
                          ✓/✗ Statements: {q.statements?.length || 0} evaluations ({q.options?.[0] || 'Đúng'} / {q.options?.[1] || 'Sai'})
                        </p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Question Modal Component */}
      <AddQuestionModal
        testId={id}
        defaultCategory={test.category || 'Technology Basics'}
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onQuestionAdded={addQuestionToList}
      />

      {/* Bulk Question Import Modal */}
      <BulkQuestionImportModal
        isOpen={showBulkImportModal}
        onClose={() => setShowBulkImportModal(false)}
        apiEndpoint={`/api/educator/tests/${id}/questions/bulk`}
        defaultCategory={test.category || 'Technology Basics'}
        onImportSuccess={(newQuestions) => {
          newQuestions.forEach(q => addQuestionToList(q));
        }}
      />

      {/* Manage Access Modal Component */}
      <ManageAccessModal
        test={{ id: test.id, _id: test._id || id, title: test.title || test.id }}
        isOpen={showAccessModal}
        onClose={() => setShowAccessModal(false)}
        onAllowedUsersUpdated={updateAllowedUsers}
        apiEndpoint={`/api/educator/tests/${id}/access`}
      />
    </div>
  );
}
