'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Trash2, Edit2, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface QuestionTableProps {
  questions: any[];
  loading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
  onDeleteQuestion: (deletedId: string) => void;
  testOptions?: Array<{ id: string; title: string }>;
}

export function QuestionTable({
  questions,
  loading,
  page,
  totalPages,
  onPageChange,
  onDeleteQuestion,
  testOptions,
}: QuestionTableProps) {
  const { t } = useLanguage();
  const [questionToDelete, setQuestionToDelete] = useState<{ id: string; text: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 sticky top-0">
            <tr>
              <th className="px-4 py-3.5 font-bold w-1/3">{t('admin.colQuestion')}</th>
              <th className="px-3 py-3.5 font-bold">{t('admin.colType')}</th>
              <th className="px-4 py-3.5 font-bold">{t('admin.colTest', undefined, 'Test')}</th>
              <th className="px-3 py-3.5 font-bold text-center">{t('admin.colPoints')}</th>
              <th className="px-3 py-3.5 font-bold text-right">{t('admin.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && questions.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                  <div className="flex justify-center items-center gap-2">
                    <div className="w-4 h-4 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin"></div>
                    {t('admin.loadingQuestions')}
                  </div>
                </td>
              </tr>
            ) : questions.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                  {t('admin.noQuestionsFound')}
                </td>
              </tr>
            ) : (
              questions.map((q) => (
                <tr key={q._id} className="hover:bg-gray-50 transition-colors group">
                  <td className="px-4 py-3.5">
                    <p
                      className="font-medium text-[#1E1B4B] truncate max-w-xs sm:max-w-sm cursor-help"
                      title={q.text || q.question_text || ''}
                    >
                      {q.text || q.question_text || 'Untitled Question'}
                    </p>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">ID: {q._id}</p>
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
                      const rawId = q.levelId || q.testId || '';
                      const title = rawId ? testTitleMap.get(rawId) : '';
                      return (
                        <div className="flex flex-col max-w-[220px]">
                          {title ? (
                            <>
                              <span className="font-bold text-[#4F46E5] text-xs sm:text-sm truncate" title={title}>
                                {title}
                              </span>
                              <span className="text-[11px] text-gray-400 font-mono truncate mt-0.5" title={rawId}>
                                {rawId}
                              </span>
                            </>
                          ) : (
                            <span className="font-bold text-[#4F46E5] text-xs sm:text-sm font-mono truncate" title={rawId}>
                              {rawId || '—'}
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-3 py-3.5 text-center font-bold text-gray-700">
                    {q.points}
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="flex justify-end gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <Link
                        href={`/admin/questions/${q._id}`}
                        className="p-1.5 text-gray-400 hover:text-[#4F46E5] hover:bg-indigo-50 rounded-lg transition-colors"
                        title="Edit question"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => setQuestionToDelete({ id: q._id, text: q.text })}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete question"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="p-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between text-sm bg-gray-50 mt-auto">
        <div className="text-gray-500 mb-4 sm:mb-0">
          {t('common.page')} <span className="font-bold text-[#1E1B4B]">{page}</span> {t('common.of')} <span className="font-bold text-[#1E1B4B]">{totalPages}</span>
        </div>
        <div className="flex gap-2">
          <button
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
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
    </>
  );
}

