'use client';

import React, { useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface DeleteQuestionModalProps {
  isOpen: boolean;
  question: any | null;
  testId: string;
  onClose: () => void;
  onQuestionDeleted: (questionId: string) => void;
}

export function DeleteQuestionModal({
  isOpen,
  question,
  testId,
  onClose,
  onQuestionDeleted
}: DeleteQuestionModalProps) {
  const { t } = useLanguage();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !question) return null;

  const questionIdentifier = question._id || question.id;
  const questionPreview = question.question_text || question.text || 'This question';

  const handleDelete = async () => {
    setDeleting(true);
    setError('');

    try {
      const res = await fetch(`/api/educator/tests/${testId}/questions/${questionIdentifier}`, {
        method: 'DELETE'
      });

      if (!res.ok) {
        // Fallback to admin/questions endpoint
        const fallbackRes = await fetch(`/api/admin/questions/${questionIdentifier}`, {
          method: 'DELETE'
        });

        if (!fallbackRes.ok) {
          const errData = await res.json().catch(() => ({}));
          setError(errData.error || 'Failed to delete question.');
          setDeleting(false);
          return;
        }
      }

      onQuestionDeleted(questionIdentifier);
      onClose();
    } catch (err: any) {
      console.error('Error deleting question:', err);
      setError(err?.message || 'Network error occurred while deleting question.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 p-6 space-y-5 animate-in zoom-in-95 duration-150">
        <div className="flex items-start justify-between gap-3">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <h3 className="text-lg font-bold text-slate-900">
            {t('educator.deleteQuestionTitle', undefined, 'Delete Question?')}
          </h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            {t('educator.deleteQuestionDesc', undefined, 'Are you sure you want to remove this question from this test? This action cannot be undone.')}
          </p>
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
          <p className="text-xs font-medium text-slate-700 line-clamp-3 italic">
            &ldquo;{questionPreview}&rdquo;
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
          >
            {t('educator.cancelBtn', undefined, 'Cancel')}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>
              {deleting
                ? t('educator.deletingQuestion', undefined, 'Deleting...')
                : t('educator.deleteQuestionConfirm', undefined, 'Delete Question')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
