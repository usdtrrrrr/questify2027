'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Trash2, Edit2, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RotateCcw, ChevronDown, CheckCircle2, AlertCircle, BookOpen, Lightbulb } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { EditExplanationModal } from '@/components/modals/EditExplanationModal';

interface QuestionTableProps {
  questions: any[];
  loading: boolean;
  page: number;
  totalPages: number;
  totalCount?: number;
  limit?: number;
  onPageChange: (newPage: number) => void;
  onLimitChange?: (newLimit: number) => void;
  onDeleteQuestion: (deletedId: string) => void;
  onExplanationUpdated?: (updatedQuestion: any) => void;
  testOptions?: Array<{ id: string; title: string }>;
  onResetFilters?: () => void;
}

export function QuestionTable({
  questions,
  loading,
  page,
  totalPages,
  totalCount,
  limit = 10,
  onPageChange,
  onLimitChange,
  onDeleteQuestion,
  onExplanationUpdated,
  testOptions,
  onResetFilters,
}: QuestionTableProps) {
  const { t, locale } = useLanguage();
  const isVi = locale === 'vi';
  const [questionToDelete, setQuestionToDelete] = useState<{ id: string; text: string } | null>(null);
  const [editingExplanationQuestion, setEditingExplanationQuestion] = useState<any | null>(null);
  const [activePopoverQId, setActivePopoverQId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const safeLimit = limit || 10;
  const actualTotal = typeof totalCount === 'number' ? totalCount : questions.length;
  const startItem = actualTotal === 0 ? 0 : (page - 1) * safeLimit + 1;
  const endItem = actualTotal === 0 ? 0 : Math.min(page * safeLimit, actualTotal);

  const testTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    (testOptions || []).forEach((opt) => {
      if (opt.id && opt.title) {
        const cleanTitle = opt.title.replace(/\s*\([^)]*\)$/, '').trim() || opt.title;
        map.set(opt.id, cleanTitle);
      }
    });
    return map;
  }, [testOptions]);

  const paginationRange = useMemo(() => {
    const total = Math.max(1, totalPages);
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages: (number | string)[] = [];
    pages.push(1);

    if (page > 3) {
      pages.push('ellipsis-left');
    }

    const start = Math.max(2, page - 1);
    const end = Math.min(total - 1, page + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (page < total - 2) {
      pages.push('ellipsis-right');
    }

    pages.push(total);
    return pages;
  }, [page, totalPages]);

  const handleDelete = async () => {
    if (!questionToDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/admin/questions/${questionToDelete.id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        onDeleteQuestion(questionToDelete.id);
        setQuestionToDelete(null);
      } else {
        const data = await res.json().catch(() => ({}));
        setDeleteError(data.error || 'Failed to delete question');
      }
    } catch (err: any) {
      console.error('Error deleting question:', err);
      setDeleteError(err.message || 'Failed to delete question');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="overflow-x-auto flex-1 relative">
        {loading && questions.length > 0 && (
          <div className="absolute inset-x-0 top-0 h-1 bg-indigo-100 overflow-hidden z-10">
            <div className="h-full bg-indigo-600 animate-pulse w-full"></div>
          </div>
        )}

        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 sticky top-0 z-0">
            <tr>
              <th className="px-4 py-3.5 font-bold w-1/3">{t('admin.colQuestion')}</th>
              <th className="px-3 py-3.5 font-bold">{t('admin.colType')}</th>
              <th className="px-4 py-3.5 font-bold">{t('admin.colTest', undefined, 'Test')}</th>
              <th className="px-3 py-3.5 font-bold text-center">{t('admin.explanationStatus') || 'Giải thích'}</th>
              <th className="px-3 py-3.5 font-bold text-center">{t('admin.colPoints')}</th>
              <th className="px-3 py-3.5 font-bold text-right">{t('admin.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && questions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-16 text-center text-gray-400">
                  <div className="flex flex-col justify-center items-center gap-3">
                    <div className="w-6 h-6 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin"></div>
                    <span className="text-sm font-medium text-gray-500">{t('admin.loadingQuestions')}</span>
                  </div>
                </td>
              </tr>
            ) : questions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-16 text-center text-gray-400">
                  <div className="flex flex-col items-center justify-center gap-2 max-w-sm mx-auto">
                    <p className="text-base font-semibold text-gray-700">{t('admin.noQuestionsFound')}</p>
                    <p className="text-xs text-gray-500">
                      {isVi
                        ? 'Không tìm thấy câu hỏi nào phù hợp với tìm kiếm hoặc bộ lọc hiện tại.'
                        : 'No questions match your current search query or filter options.'}
                    </p>
                    {onResetFilters && (
                      <button
                        type="button"
                        onClick={onResetFilters}
                        className="mt-3 px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{isVi ? 'Đặt lại bộ lọc' : 'Clear all filters'}</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              questions.map((q) => {
                const hasExp = Boolean(q.explanation && String(q.explanation).trim().length > 0);
                return (
                <tr key={q._id} className="hover:bg-gray-50 transition-colors group">
                  <td className="px-4 py-3.5">
                    <p
                      className="font-medium text-[#1E1B4B] truncate max-w-xs sm:max-w-sm cursor-help"
                      title={q.text || q.question_text || ''}
                    >
                      {q.text || q.question_text || 'Untitled Question'}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {q.isSharedToBank && (
                        <span
                          className="px-1.5 py-0.5 bg-amber-50 border border-amber-200/80 rounded text-[10px] font-bold text-amber-700 shrink-0"
                          title="Shared into Question Bank"
                        >
                          {t('admin.sharedToBankBadge', undefined, 'Bank')}
                        </span>
                      )}
                      {q.id && q.id !== q._id && (
                        <span
                          className="px-1.5 py-0.5 bg-indigo-50 border border-indigo-200/80 rounded text-[11px] font-mono font-bold text-indigo-700 shrink-0"
                          title="Question Code"
                        >
                          {q.id}
                        </span>
                      )}
                      <span className="text-xs text-gray-400 font-mono truncate max-w-[180px]" title={`ID: ${q._id}`}>
                        ID: {q._id}
                      </span>
                    </div>
                    {Array.isArray(q.tags) && q.tags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        {q.tags.slice(0, 3).map((tag: string, tIdx: number) => (
                          <span
                            key={tIdx}
                            className="px-1.5 py-0.5 bg-indigo-50/70 border border-indigo-100 text-[#4F46E5] rounded text-[10px] font-medium"
                          >
                            #{tag}
                          </span>
                        ))}
                        {q.tags.length > 3 && (
                          <span
                            className="text-[10px] text-gray-400 font-semibold cursor-help"
                            title={q.tags.join(', ')}
                          >
                            +{q.tags.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="flex flex-col items-start gap-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5] bg-indigo-50 px-2 py-1 rounded-md">
                        {q.type.replace(/_/g, ' ')}
                      </span>
                      {q.category && (
                        <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded tracking-wide">
                          {q.category}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    {(() => {
                      const testIds: string[] = Array.isArray(q.testIds) && q.testIds.length > 0
                        ? q.testIds
                        : (q.levelId || q.testId ? [q.levelId || q.testId] : []);
                      const primaryId = testIds[0] || '';
                      const title = primaryId ? testTitleMap.get(primaryId) : '';
                      const extraCount = testIds.length - 1;
                      const isPopoverOpen = activePopoverQId === q._id;

                      return (
                        <div className="flex flex-col max-w-[220px] relative">
                          {title ? (
                            <>
                              <span className="font-bold text-[#4F46E5] text-xs sm:text-sm truncate" title={title}>
                                {title}
                              </span>
                              <span className="text-[11px] text-gray-400 font-mono truncate mt-0.5" title={primaryId}>
                                {primaryId}
                              </span>
                            </>
                          ) : (
                            <span className="font-bold text-[#4F46E5] text-xs sm:text-sm font-mono truncate" title={primaryId}>
                              {primaryId || '—'}
                            </span>
                          )}

                          {extraCount > 0 && (
                            <div className="relative inline-block mt-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActivePopoverQId(isPopoverOpen ? null : q._id);
                                }}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-[#4F46E5] border border-indigo-200/80 text-[10px] font-bold transition-colors cursor-pointer shadow-2xs"
                                title={isVi ? `Gắn với ${testIds.length} bài thi` : `Linked to ${testIds.length} tests`}
                              >
                                <span>+{extraCount} {isVi ? 'bài khác' : 'others'}</span>
                                <ChevronDown className={`w-2.5 h-2.5 transition-transform ${isPopoverOpen ? 'rotate-180' : ''}`} />
                              </button>

                              {isPopoverOpen && (
                                <div
                                  className="absolute left-0 top-full mt-1.5 w-64 p-2.5 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 z-50 text-left animate-in fade-in-50 zoom-in-95 duration-100"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5 pb-1 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                    <span>{isVi ? 'Danh sách bài thi' : 'Linked Tests'}</span>
                                    <span className="px-1.5 py-0.2 bg-indigo-50 text-indigo-700 rounded text-[10px] font-bold">
                                      {testIds.length}
                                    </span>
                                  </div>
                                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                                    {testIds.map((tid: string, idx: number) => {
                                      const tTitle = testTitleMap.get(tid) || tid;
                                      return (
                                        <div
                                          key={idx}
                                          className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/60 flex flex-col"
                                        >
                                          <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 truncate" title={tTitle}>
                                            {tTitle}
                                          </p>
                                          <p className="text-[10px] font-mono text-slate-400 truncate mt-0.5" title={tid}>
                                            {tid}
                                          </p>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-3 py-3.5 text-center">
                    {hasExp ? (
                      <button
                        type="button"
                        id={`btn-explanation-${q._id}`}
                        onClick={() => setEditingExplanationQuestion(q)}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 hover:text-amber-600 border border-amber-500/30 transition-all shadow-2xs group/bulb cursor-pointer"
                        title={q.explanation ? `${t('admin.hasExplanation') || 'Có giải thích'}: ${q.explanation}` : (t('admin.hasExplanation') || 'Có giải thích')}
                      >
                        <Lightbulb className="w-4 h-4 fill-amber-400 text-amber-500 transition-transform group-hover/bulb:scale-110" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        id={`btn-explanation-${q._id}`}
                        onClick={() => setEditingExplanationQuestion(q)}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer group/bulb"
                        title={t('admin.missingExplanationPrompt') || 'Chưa có giải thích — Nhấn để thêm'}
                      >
                        <Lightbulb className="w-4 h-4 transition-transform group-hover/bulb:scale-110" />
                      </button>
                    )}
                  </td>
                  <td className="px-3 py-3.5 text-center font-bold text-gray-700">
                    {q.points}
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="flex justify-end gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <Link
                        id={`btn-edit-question-${q._id}`}
                        href={`/admin/questions/${q._id}`}
                        className="p-1.5 text-gray-400 hover:text-[#4F46E5] hover:bg-indigo-50 rounded-lg transition-colors"
                        title="Edit question"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Link>
                      <button
                        id={`btn-delete-question-${q._id}`}
                        onClick={() => setQuestionToDelete({ id: q._id, text: q.text })}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete question"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Enhanced Pagination Bar */}
      <div className="p-4 border-t border-gray-200 flex flex-col md:flex-row items-center justify-between gap-4 text-sm bg-gray-50 mt-auto">
        {/* Left: Range and Items Per Page */}
        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-gray-600">
          <div>
            {isVi ? (
              <span>
                Hiển thị <span className="font-bold text-gray-900">{startItem}</span> - <span className="font-bold text-gray-900">{endItem}</span> trong tổng số <span className="font-bold text-indigo-700">{actualTotal}</span> câu hỏi
              </span>
            ) : (
              <span>
                Showing <span className="font-bold text-gray-900">{startItem}</span> - <span className="font-bold text-gray-900">{endItem}</span> of <span className="font-bold text-indigo-700">{actualTotal}</span> questions
              </span>
            )}
          </div>

          {onLimitChange && (
            <div className="flex items-center gap-1.5 pl-3 border-l border-gray-300">
              <span className="text-gray-500">{isVi ? 'Số câu/trang:' : 'Per page:'}</span>
              <div className="relative">
                <select
                  id="select-questions-limit"
                  value={safeLimit}
                  onChange={(e) => onLimitChange(Number(e.target.value))}
                  className="appearance-none pl-2 pr-6 py-1 border border-gray-300 rounded-lg bg-white text-gray-800 font-semibold focus:ring-2 focus:ring-[#4F46E5] outline-none cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-gray-400">
                  <ChevronDown className="w-3 h-3" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Page Navigation Controls */}
        <div className="flex items-center gap-1">
          {/* First Page */}
          <button
            id="btn-questions-first-page"
            disabled={page <= 1}
            onClick={() => onPageChange(1)}
            className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-xs cursor-pointer"
            title={isVi ? 'Trang đầu' : 'First page'}
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>

          {/* Previous Page */}
          <button
            id="btn-questions-prev-page"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-xs cursor-pointer"
            title={isVi ? 'Trang trước' : 'Previous page'}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Numeric Page Buttons */}
          <div className="flex items-center gap-1 mx-1">
            {paginationRange.map((item, idx) => {
              if (item === 'ellipsis-left' || item === 'ellipsis-right') {
                return (
                  <span key={`${item}-${idx}`} className="px-2 py-1 text-gray-400 font-bold select-none">
                    ...
                  </span>
                );
              }
              const pageNum = Number(item);
              const isActive = pageNum === page;
              return (
                <button
                  key={pageNum}
                  id={`btn-questions-page-${pageNum}`}
                  onClick={() => onPageChange(pageNum)}
                  className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer ${
                    isActive
                      ? 'bg-[#4F46E5] text-white shadow-indigo-200'
                      : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>

          {/* Next Page */}
          <button
            id="btn-questions-next-page"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-xs cursor-pointer"
            title={isVi ? 'Trang kế' : 'Next page'}
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Last Page */}
          <button
            id="btn-questions-last-page"
            disabled={page >= totalPages}
            onClick={() => onPageChange(totalPages)}
            className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-xs cursor-pointer"
            title={isVi ? 'Trang cuối' : 'Last page'}
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {questionToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl">
            <h3 className="text-xl font-bold text-[#1E1B4B] mb-2">{t('admin.deleteQuestionTitle')}</h3>
            <p className="text-gray-600 mb-6 leading-relaxed text-sm">
              {t('admin.deleteQuestionDesc')}
              <br /><br />
              <span className="italic text-gray-500 border-l-4 border-gray-200 pl-3 block my-2">&quot;{questionToDelete.text}&quot;</span>
              <br />
              <span className="text-xs text-red-600 font-medium">{t('admin.deleteQuestionWarning')}</span>
            </p>
            {deleteError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
                {deleteError}
              </div>
            )}
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setQuestionToDelete(null)}
                disabled={deleting}
                className="px-4 py-2 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {deleting ? t('common.loading') : t('common.delete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Explanation Editor Modal */}
      <EditExplanationModal
        isOpen={Boolean(editingExplanationQuestion)}
        question={editingExplanationQuestion}
        onClose={() => setEditingExplanationQuestion(null)}
        onSaved={(updated) => {
          if (onExplanationUpdated) {
            onExplanationUpdated(updated);
          }
          setEditingExplanationQuestion(null);
        }}
      />
    </>
  );
}

