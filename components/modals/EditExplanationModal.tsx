// components/modals/EditExplanationModal.tsx — Focused Manual Explanation Editor Modal for Admin and Educator
'use client';

import React, { useState } from 'react';
import { X, CheckCircle2, AlertCircle, Save, BookOpen, Lightbulb } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface EditExplanationModalProps {
  isOpen: boolean;
  question: any | null;
  testId?: string;
  onClose: () => void;
  onSaved: (updatedQuestion: any) => void;
}

interface DialogContentProps {
  question: any;
  testId?: string;
  onClose: () => void;
  onSaved: (updatedQuestion: any) => void;
}

function EditExplanationDialogContent({
  question,
  testId,
  onClose,
  onSaved
}: DialogContentProps) {
  const { t, locale } = useLanguage();
  const isVi = locale === 'vi';

  const [explanation, setExplanation] = useState<string>(() => question?.explanation || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);

      const targetId = question.id || question._id;
      const endpoint = testId
        ? `/api/educator/tests/${testId}/questions/${targetId}`
        : `/api/admin/questions/${targetId}`;

      let res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...question,
          explanation: explanation.trim()
        })
      });

      // Fallback to admin route if educator route fails or vice-versa
      if (!res.ok && testId) {
        res = await fetch(`/api/admin/questions/${targetId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...question,
            explanation: explanation.trim()
          })
        });
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok || (!data.success && !data.question)) {
        throw new Error(data.error || 'Failed to save explanation');
      }

      const updated = data.question || {
        ...question,
        explanation: explanation.trim()
      };

      onSaved(updated);
      onClose();
    } catch (err: any) {
      console.error('Error updating explanation:', err);
      setError(err.message || 'Could not save explanation');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white w-full max-w-2xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
              <Lightbulb className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                {t('admin.editExplanationModalTitle') || 'Chỉnh sửa Lời giải thích Câu hỏi'}
              </h3>
              <p className="text-xs text-slate-500">
                ID: <span className="font-mono font-bold text-slate-700">{question.id || question._id}</span>
                {question.category && ` · ${question.category}`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Question Context Preview */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              {isVi ? 'Nội dung câu hỏi' : 'Question Content'}
            </div>
            <p className="font-semibold text-slate-900 leading-snug">
              {question.question_text || question.text}
            </p>

            {question.correct_answer !== undefined && (
              <div className="pt-2 text-xs text-emerald-800 flex items-start gap-1.5 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>{isVi ? 'Đáp án đúng: ' : 'Correct Answer: '}</strong>
                  {typeof question.correct_answer === 'object'
                    ? JSON.stringify(question.correct_answer)
                    : String(question.correct_answer)}
                </span>
              </div>
            )}
          </div>

          {/* Explanation Textarea */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="explanation-editor" className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-primary" />
                <span>{t('admin.explanationLabel') || 'Nội dung Giải thích chi tiết'}</span>
              </label>
              <span className={`text-[11px] font-medium ${explanation.trim() ? 'text-emerald-600' : 'text-amber-600'}`}>
                {explanation.trim() ? (isVi ? 'Đã có nội dung' : 'Filled') : (isVi ? 'Đang trống' : 'Empty')}
              </span>
            </div>

            <textarea
              id="explanation-editor"
              rows={6}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder={isVi ? 'Nhập lời giải thích rõ ràng, chi tiết vì sao đáp án đúng và phân tích kiến thức cần nhớ...' : 'Enter a clear, detailed explanation explaining why the answer is correct and key concepts to remember...'}
              className="w-full p-3.5 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 text-sm outline-hidden transition-all resize-y leading-relaxed text-slate-800"
            />
            <p className="text-[11px] text-slate-400">
              {isVi ? 'Lời giải này sẽ hiển thị cho học sinh ở Chế độ Luyện tập (Train Mode) và trang Tổng kết kết quả (Results).' : 'This explanation will be presented to students in Practice / Train Mode and on Results review.'}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            {isVi ? 'Hủy bỏ' : 'Cancel'}
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-2.5 bg-primary hover:bg-primary/90 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>{isVi ? 'Đang lưu...' : 'Saving...'}</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{isVi ? 'Lưu lời giải' : 'Save Explanation'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export function EditExplanationModal({
  isOpen,
  question,
  testId,
  onClose,
  onSaved
}: EditExplanationModalProps) {
  if (!isOpen || !question) return null;

  return (
    <EditExplanationDialogContent
      key={question.id || question._id}
      question={question}
      testId={testId}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}
