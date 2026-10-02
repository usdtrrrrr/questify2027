'use client';

import { useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { 
  ArrowLeft, 
  Plus, 
  FileQuestion, 
  Layers, 
  Shield,
  Activity,
  Library,
  Settings,
  Upload,
  Copy,
  Check,
  Crosshair,
  ArrowLeftRight,
  ListOrdered,
  CheckSquare,
  FileSpreadsheet,
  Edit3,
  Trash2,
  AlertCircle,
  Lightbulb,
  CheckCircle2,
  ChevronDown,
  Search,
  X
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useEducatorTest } from '@/hooks/useEducatorTest';
import { AddQuestionModal } from '@/components/educator/AddQuestionModal';
import { EditQuestionModal } from '@/components/educator/EditQuestionModal';
import { DeleteQuestionModal } from '@/components/educator/DeleteQuestionModal';
import { ImportQuestionModal } from '@/components/educator/ImportQuestionModal';
import { SmartQuestionUploadModal } from '@/components/educator/SmartQuestionUploadModal';
import { CsvImportGuideModal } from '@/components/educator/CsvImportGuideModal';
import { ManageAccessModal } from '@/components/shared/ManageAccessModal';
import { AlertModal } from '@/components/shared/AlertModal';
import { TestStatisticsView } from '@/components/educator/TestStatisticsView';
import { EditTestSettingsForm } from '@/components/educator/EditTestSettingsForm';
import { EditExplanationModal } from '@/components/modals/EditExplanationModal';

export default function EducatorTestDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { t, locale } = useLanguage();
  const isVi = locale === 'vi';
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.role === 'admin';
  const { 
    loading, 
    test, 
    questions, 
    stats, 
    error, 
    refresh, 
    togglePublish, 
    toggleMode, 
    addQuestionToList, 
    addQuestionsToList, 
    updateQuestionInList, 
    deleteQuestionFromList, 
    updateAllowedUsers, 
    updateAllowedGroups,
    alertModal,
    closeAlertModal
  } = useEducatorTest(id);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showSmartUploadModal, setShowSmartUploadModal] = useState(false);
  const [showCsvGuideModal, setShowCsvGuideModal] = useState(false);
  const [showAccessModal, setShowAccessModal] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<any | null>(null);
  const [editingExplanationQuestion, setEditingExplanationQuestion] = useState<any | null>(null);
  const [explanationFilter, setExplanationFilter] = useState<'all' | 'has' | 'missing'>('all');
  const [questionSearchQuery, setQuestionSearchQuery] = useState('');
  const [deletingQuestion, setDeletingQuestion] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'stats' | 'questions' | 'settings'>('stats');
  const [copiedId, setCopiedId] = useState(false);

  const handleCopyId = () => {
    const testIdToCopy = test?.id || test?._id || id;
    if (!testIdToCopy) return;
    navigator.clipboard.writeText(testIdToCopy);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-slate-500 font-medium">
        <div className="w-6 h-6 rounded-full border-2 border-primary border-t-transparent animate-spin mr-3"></div>
        Loading test management workspace...
      </div>
    );
  }

  if (error || !test) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="p-6 bg-danger/10 border border-danger/20 text-danger rounded-2xl">
          <h2 className="font-bold text-lg mb-1">Access Restricted or Not Found</h2>
          <p className="text-sm">{error || 'Test could not be loaded.'}</p>
          <Link
            href="/educator"
            className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-danger text-white rounded-xl text-sm font-bold hover:bg-danger/90 transition-all duration-200"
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
          <button
            type="button"
            onClick={() => router.back()}
            className="p-2.5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all duration-200 text-slate-500 shadow-sm cursor-pointer"
            title="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              {isAdmin && (
                <>
                  <Link href="/admin/tests" className="text-xs font-bold text-indigo-600 hover:underline">
                    Admin Tests
                  </Link>
                  <span className="text-slate-300 text-xs">/</span>
                </>
              )}
              <Link href="/educator" className="text-xs font-bold text-slate-500 hover:text-slate-800 hover:underline">
                Educator Portal
              </Link>
              <span className="text-slate-300 text-xs">/</span>
              <span className="px-2.5 py-0.5 bg-primary/10 text-primary text-xs font-black uppercase tracking-wider rounded-md">
                {test.category || 'General'}
              </span>
              <span className="text-xs font-bold text-slate-700 max-w-xs truncate" title={test.title}>
                {test.title}
              </span>
              <div className="relative inline-flex items-center">
                <button
                  type="button"
                  onClick={handleCopyId}
                  title="Copy Test ID"
                  className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                  aria-label="Copy Test ID"
                >
                  {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                {copiedId && (
                  <span className="absolute left-full ml-1.5 px-2 py-0.5 bg-slate-900 text-white text-[11px] font-medium rounded shadow whitespace-nowrap z-10">
                    Đã copy ID
                  </span>
                )}
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-ink tracking-tight">{test.title}</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {(() => {
            const userCount = Array.isArray(test.allowedUsers) ? test.allowedUsers.length : 0;
            const groupCount = Array.isArray(test.allowedGroupIds) ? test.allowedGroupIds.length : (Array.isArray(test.allowedGroups) ? test.allowedGroups.length : 0);
            const totalRestrictions = userCount + groupCount;
            return (
              <button
                type="button"
                onClick={() => setShowAccessModal(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-white border border-primary/20 text-primary hover:bg-primary/10 font-bold rounded-xl transition-all duration-200 text-xs shadow-sm"
              >
                <Shield className="w-4 h-4 text-primary" />
                Manage Access {totalRestrictions > 0 && `(${totalRestrictions})`}
              </button>
            );
          })()}

          <button
            type="button"
            onClick={togglePublish}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition-all duration-200 shadow-sm ${
              test.is_published
                ? 'bg-success/10 text-success hover:bg-success/20'
                : 'bg-slate-50 text-ink hover:bg-slate-100'
            }`}
          >
            {test.is_published ? '● Published (Active)' : '○ Draft (Unpublished)'}
          </button>

          {/* Location 1: Top Header Action Buttons */}
          <button
            type="button"
            onClick={() => setShowSmartUploadModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 text-emerald-800 border border-emerald-200/80 hover:bg-emerald-100/80 font-bold rounded-xl transition-all duration-200 text-sm shadow-xs"
          >
            <Upload className="w-4 h-4 text-emerald-600" /> Upload CSV
          </button>

          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary/10 text-primary hover:bg-primary/20 font-bold rounded-xl transition-all duration-200 text-sm shadow-sm"
          >
            <Library className="w-4 h-4" /> Import from Bank
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-all duration-200 text-sm shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Question
          </button>
        </div>
      </div>

      {/* Primary Tab Switcher */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-50 rounded-2xl w-fit border border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('stats')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-xs transition-all duration-200 cursor-pointer ${
            activeTab === 'stats'
              ? 'bg-white text-ink shadow-xs'
              : 'text-slate-500 hover:text-ink'
          }`}
        >
          <Activity className="w-4 h-4 text-primary" />
          <span>Test Statistics & Analytics</span>
          {stats && stats.totalAttempts > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-black border border-primary/20">
              {stats.totalAttempts} {stats.totalAttempts === 1 ? 'attempt' : 'attempts'}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('questions')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-xs transition-all duration-200 cursor-pointer ${
            activeTab === 'questions'
              ? 'bg-white text-ink shadow-xs'
              : 'text-slate-500 hover:text-ink'
          }`}
        >
          <Layers className="w-4 h-4 text-primary" />
          <span>Question Bank</span>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-ink text-[10px] font-black">
            {questions.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-xs transition-all duration-200 cursor-pointer ${
            activeTab === 'settings'
              ? 'bg-white text-ink shadow-xs'
              : 'text-slate-500 hover:text-ink'
          }`}
        >
          <Settings className="w-4 h-4 text-primary" />
          <span>Test Settings</span>
        </button>
      </div>

      {activeTab === 'stats' ? (
        <TestStatisticsView test={test} questions={questions} stats={stats} />
      ) : activeTab === 'settings' ? (
        <EditTestSettingsForm test={test} onUpdated={refresh} />
      ) : (
        <div className="space-y-8">
          {/* Allowed Modes Configuration */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-ink">Allowed Modes</h3>
              <p className="text-xs text-slate-500 mt-0.5">Control whether students can practice in Train Mode, take formal Test Mode assessments, or both.</p>
            </div>
            <div className="flex flex-wrap items-center gap-6" id="allowed-modes-educator-group">
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold text-ink select-none">
                <input
                  type="checkbox"
                  id="educator-train-mode-checkbox"
                  checked={(test.allowedModes || ['test']).includes('train')}
                  onChange={() => toggleMode('train')}
                  className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 cursor-pointer accent-primary"
                />
                <span>Train Mode</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold text-ink select-none">
                <input
                  type="checkbox"
                  id="educator-test-mode-checkbox"
                  checked={(test.allowedModes || ['test']).includes('test')}
                  onChange={() => toggleMode('test')}
                  className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 cursor-pointer accent-primary"
                />
                <span>Test Mode</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold text-ink select-none">
                <input
                  type="checkbox"
                  id="educator-perfect-mode-checkbox"
                  checked={(test.allowedModes || ['test']).includes('perfect')}
                  onChange={() => toggleMode('perfect')}
                  className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 cursor-pointer accent-primary"
                />
                <span>Perfect Mode</span>
              </label>
            </div>
          </div>

          {test.description && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Test Description & Instructions</h3>
              <p className="text-ink text-sm leading-relaxed">{test.description}</p>
            </div>
          )}

          {/* Questions Section */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg font-bold text-ink">Test Questions ({questions.length})</h2>
                  {questions.filter(q => !q.explanation?.trim()).length > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                      {questions.filter(q => !q.explanation?.trim()).length} {isVi ? 'thiếu giải thích' : 'missing explanation'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 font-medium">Questions included when students start this assessment level.</p>
              </div>

              {/* Filters & Actions */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Search */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                    <Search className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    value={questionSearchQuery}
                    onChange={(e) => setQuestionSearchQuery(e.target.value)}
                    placeholder={isVi ? 'Tìm câu hỏi...' : 'Search questions...'}
                    className="pl-8 pr-7 py-1.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all w-36 sm:w-44"
                  />
                  {questionSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setQuestionSearchQuery('')}
                      className="absolute inset-y-0 right-0 pr-2 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Explanation Filter */}
                <div className="relative">
                  <select
                    id="select-educator-explanation-filter"
                    value={explanationFilter}
                    onChange={(e) => setExplanationFilter(e.target.value as 'all' | 'has' | 'missing')}
                    className="appearance-none pl-3 pr-8 py-1.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 bg-white focus:ring-2 focus:ring-primary focus:border-primary outline-none cursor-pointer shadow-2xs"
                  >
                    <option value="all">{t('educator.allQuestionsFilter') || 'Tất cả câu hỏi'} ({questions.length})</option>
                    <option value="has">{t('educator.withExplanationFilter') || 'Đã có giải thích'} ({questions.filter(q => q.explanation?.trim()).length})</option>
                    <option value="missing">{t('educator.missingExplanationFilter') || 'Chưa có giải thích'} ({questions.filter(q => !q.explanation?.trim()).length})</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
                    <ChevronDown className="w-3.5 h-3.5" />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCsvGuideModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200/80 hover:bg-indigo-100/80 rounded-xl font-bold text-xs transition-all duration-200 shadow-xs cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-600" /> CSV Guide
                </button>
                <button
                  type="button"
                  onClick={() => setShowSmartUploadModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200/80 hover:bg-emerald-100/80 rounded-xl font-bold text-xs transition-all duration-200 shadow-xs cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-600" /> Upload CSV
                </button>
                <button
                  type="button"
                  onClick={() => setShowImportModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-xl font-bold text-xs transition-all duration-200 shadow-xs cursor-pointer"
                >
                  <Library className="w-3.5 h-3.5" /> Import
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-primary text-white hover:bg-primary/90 rounded-xl font-bold text-xs transition-all duration-200 shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>

            {questions.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-12 h-12 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <FileQuestion className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-ink mb-1">No questions added yet</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mb-5 font-medium">
                  Click &quot;Add Question&quot; to build questions for this test using single choice, multiple choice, true/false, matching, ordering, or hotspot formats.
                </p>

                {/* Empty state action buttons */}
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowSmartUploadModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold rounded-xl hover:bg-emerald-100 transition-all duration-200 text-xs shadow-sm cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-emerald-600" /> Upload from CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowImportModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary/10 text-primary font-bold rounded-xl hover:bg-primary/20 transition-all duration-200 text-xs shadow-sm cursor-pointer"
                  >
                    <Library className="w-4 h-4" /> Import from Bank
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-all duration-200 text-xs shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Add First Question
                  </button>
                </div>
              </div>
            ) : (() => {
              const filteredList = questions.filter(q => {
                const hasExp = Boolean(q.explanation && String(q.explanation).trim().length > 0);
                if (explanationFilter === 'has' && !hasExp) return false;
                if (explanationFilter === 'missing' && hasExp) return false;
                if (questionSearchQuery.trim()) {
                  const query = questionSearchQuery.toLowerCase().trim();
                  const qText = (q.question_text || q.text || '').toLowerCase();
                  const matchTag = Array.isArray(q.tags) && q.tags.some((t: string) => t.toLowerCase().includes(query));
                  const matchCategory = (q.category || '').toLowerCase().includes(query);
                  if (!qText.includes(query) && !matchTag && !matchCategory) {
                    return false;
                  }
                }
                return true;
              });

              if (filteredList.length === 0) {
                return (
                  <div className="p-10 text-center text-slate-500">
                    <p className="text-sm font-semibold text-slate-700">
                      {isVi ? 'Không tìm thấy câu hỏi nào phù hợp với bộ lọc.' : 'No questions match your current filters.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setExplanationFilter('all');
                        setQuestionSearchQuery('');
                      }}
                      className="mt-3 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                    >
                      {isVi ? 'Đặt lại bộ lọc' : 'Reset filters'}
                    </button>
                  </div>
                );
              }

              return (
                <div className="divide-y divide-slate-200">
                  {filteredList.map((q, idx) => {
                    const hasExp = Boolean(q.explanation && String(q.explanation).trim().length > 0);
                    return (
                      <div key={q._id || q.id || idx} className="p-6 hover:bg-slate-50/70 transition-all duration-200 flex items-start justify-between gap-4">
                        <div className="space-y-2 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-slate-100 text-ink text-xs font-bold flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span className="px-2 py-0.5 bg-primary/10 text-primary text-[11px] font-bold uppercase tracking-wider rounded-md capitalize">
                              {q.question_type?.replace(/_/g, ' ') || 'Unknown'}
                            </span>
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[11px] font-semibold rounded-md">
                              {q.category || 'General'}
                            </span>
                            <span className="text-xs text-success font-bold">
                              {q.points || 1} {q.points === 1 ? 'pt' : 'pts'}
                            </span>

                            {/* Explanation Status Indicator Badge */}
                            {hasExp ? (
                              <button
                                type="button"
                                onClick={() => setEditingExplanationQuestion(q)}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors shadow-2xs cursor-pointer"
                                title={q.explanation}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span>{t('educator.hasExplanation') || 'Đã có giải thích'}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setEditingExplanationQuestion(q)}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors shadow-2xs cursor-pointer"
                              >
                                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                <span>{t('educator.missingExplanation') || 'Thiếu giải thích'}</span>
                                <span className="text-amber-900 underline font-extrabold">{t('educator.fillExplanation') || 'Điền'}</span>
                              </button>
                            )}

                            {Array.isArray(q.tags) && q.tags.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1">
                                {q.tags.map((tag: string, tIdx: number) => (
                                  <span
                                    key={tIdx}
                                    className="px-1.5 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 text-[11px] font-semibold rounded-md"
                                  >
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <p className="text-sm font-semibold text-ink leading-snug whitespace-pre-line">
                            {q.question_text || q.text}
                          </p>

                          {/* Quick Preview of answers/zones */}
                          {q.question_type === 'single_choice' || q.question_type === 'multiple_choice' ? (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {q.options?.map((opt: any, optIdx: number) => {
                                const optText = typeof opt === 'string' ? opt : (opt?.text ?? '');
                                const isCorrect = Array.isArray(q.correct_answer) 
                                  ? q.correct_answer.includes(optText) 
                                  : q.correct_answer === optText;
                                return (
                                  <span
                                    key={optIdx}
                                    className={`text-xs px-2 py-0.5 rounded-md ${
                                      isCorrect
                                        ? 'bg-success/10 text-success font-bold border border-success/20'
                                        : 'bg-slate-100 text-slate-500'
                                    }`}
                                  >
                                    {optText}
                                  </span>
                                );
                              })}
                            </div>
                          ) : q.question_type === 'hotspot' ? (
                            <p className="text-xs text-primary font-medium flex items-center gap-1.5">
                              <Crosshair className="w-3.5 h-3.5" />
                              <span>Hotspot Canvas: {q.zones?.length || 0} target zones configured</span>
                            </p>
                          ) : q.question_type === 'matching' ? (
                            <p className="text-xs text-primary font-medium flex items-center gap-1.5">
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                              <span>Matching: {Array.isArray(q.correct_answer) ? q.correct_answer.length : 0} item pairs</span>
                            </p>
                          ) : q.question_type === 'ordering' ? (
                            <p className="text-xs text-primary font-medium flex items-center gap-1.5">
                              <ListOrdered className="w-3.5 h-3.5" />
                              <span>Ordering Sequence: {q.options?.length || 0} steps</span>
                            </p>
                          ) : q.question_type === 'multiple_true_false' || q.question_type === 'matrix_choice' ? (
                            <p className="text-xs text-primary font-medium flex items-center gap-1.5">
                              <CheckSquare className="w-3.5 h-3.5" />
                              <span>Statements: {q.statements?.length || 0} evaluations ({(typeof q.options?.[0] === 'object' ? q.options?.[0]?.text : q.options?.[0]) || 'Đúng'} / {(typeof q.options?.[1] === 'object' ? q.options?.[1]?.text : q.options?.[1]) || 'Sai'})</span>
                            </p>
                          ) : null}
                        </div>

                        {/* Question action buttons: Explanation, Edit and Delete */}
                        <div className="flex items-center gap-1.5 self-start shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingExplanationQuestion(q)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-2xs"
                            title={t('educator.editExplanation', undefined, 'Edit Explanation')}
                          >
                            <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                            <span className="hidden sm:inline">{t('educator.editExplanation', undefined, 'Lời giải')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingQuestion(q)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-primary/10 text-slate-700 hover:text-primary font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-2xs"
                            title={t('educator.editQuestion', undefined, 'Edit Question')}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{t('educator.editQuestion', undefined, 'Edit')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingQuestion(q)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-2xs"
                            title={t('educator.deleteQuestion', undefined, 'Delete Question')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t('educator.deleteQuestion', undefined, 'Delete')}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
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

      {/* Edit Question Modal Component */}
      <EditQuestionModal
        isOpen={!!editingQuestion}
        question={editingQuestion}
        testId={id}
        onClose={() => setEditingQuestion(null)}
        onQuestionUpdated={(updated) => {
          updateQuestionInList(updated);
        }}
      />

      {/* Delete Question Modal Component */}
      <DeleteQuestionModal
        isOpen={!!deletingQuestion}
        question={deletingQuestion}
        testId={id}
        onClose={() => setDeletingQuestion(null)}
        onQuestionDeleted={(deletedId) => {
          deleteQuestionFromList(deletedId);
        }}
      />

      {/* Import Question Modal Component */}
      <ImportQuestionModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        testId={id}
        onQuestionsImported={(imported) => {
          addQuestionsToList(imported);
          setActiveTab('questions');
        }}
      />

      {/* Smart Question CSV Upload Modal */}
      <SmartQuestionUploadModal
        isOpen={showSmartUploadModal}
        onClose={() => setShowSmartUploadModal(false)}
        targetTestId={id}
        testTitle={test.title}
        testCategory={test.category}
        isAdmin={isAdmin}
        onUploadSuccess={() => {
          refresh();
          setActiveTab('questions');
        }}
      />

      {/* CSV Import Template Guide Modal */}
      <CsvImportGuideModal
        isOpen={showCsvGuideModal}
        onClose={() => setShowCsvGuideModal(false)}
        onSelectSample={() => {
          setShowCsvGuideModal(false);
          setShowSmartUploadModal(true);
        }}
      />

      {/* Manage Access Modal Component */}
      {showAccessModal && (
        <ManageAccessModal
          test={{
            id: test.id,
            _id: test._id || id,
            title: test.title || test.id,
            allowedUsers: test.allowedUsers,
            allowedGroupIds: test.allowedGroupIds || test.allowedGroups
          }}
          isOpen={showAccessModal}
          onClose={() => setShowAccessModal(false)}
          onAllowedUsersUpdated={updateAllowedUsers}
          onAllowedGroupsUpdated={updateAllowedGroups}
          apiEndpoint={`/api/educator/tests/${id}/access`}
        />
      )}

      {/* Manual Explanation Editor Modal */}
      <EditExplanationModal
        isOpen={Boolean(editingExplanationQuestion)}
        question={editingExplanationQuestion}
        testId={id}
        onClose={() => setEditingExplanationQuestion(null)}
        onSaved={(updated) => {
          updateQuestionInList(updated);
          setEditingExplanationQuestion(null);
        }}
      />

      {/* Alert / Notification Feedback Modal */}
      {alertModal && (
        <AlertModal
          isOpen={alertModal.isOpen}
          title={alertModal.title}
          message={alertModal.message}
          type={alertModal.type || 'info'}
          onClose={closeAlertModal}
        />
      )}
    </div>
  );
}
