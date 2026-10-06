// components/admin/categories/DeleteCategoryModal.tsx — Delete Category Confirmation Modal with Test Count Check
'use client';

import React, { useState } from 'react';
import { AlertTriangle, Loader2, X, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { CategoryItem } from './CategoryModal';

interface DeleteCategoryModalProps {
  isOpen: boolean;
  category: CategoryItem | null;
  onClose: () => void;
  onSuccess: (deletedId: string) => void;
}

export function DeleteCategoryModal({
  isOpen,
  category,
  onClose,
  onSuccess
}: DeleteCategoryModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !category) return null;

  const testCount = category.testCount || 0;
  const isBlocked = testCount > 0;

  const handleDelete = async () => {
    if (isBlocked) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/categories/${category.id}`, {
        method: 'DELETE'
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Có lỗi xảy ra khi xóa danh mục.');
      }

      onSuccess(category.id);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Xóa danh mục thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isBlocked ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400' : 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'}`}>
              {isBlocked ? <ShieldAlert className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-black text-ink dark:text-slate-100">
                {isBlocked ? 'Chặn Xóa Danh Mục' : 'Xác Nhận Xóa Danh Mục'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {category.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs font-semibold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {isBlocked ? (
            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-xs font-black text-amber-900 dark:text-amber-200">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
                <span>Không thể xóa danh mục đang có bài thi!</span>
              </div>
              <p className="text-xs text-amber-800/90 dark:text-amber-300 leading-relaxed font-medium">
                Hiện đang có <strong className="font-bold underline text-amber-950 dark:text-amber-100">{testCount} bài thi</strong> gắn với danh mục <strong>&ldquo;{category.name}&rdquo;</strong>.
              </p>
              <p className="text-xs text-amber-800/90 dark:text-amber-300 leading-relaxed font-medium">
                Hệ thống yêu cầu bạn phải chuyển các bài thi này sang danh mục khác trước khi thực hiện thao tác xóa danh mục.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                Bạn có chắc chắn muốn xóa danh mục <strong>&ldquo;{category.name}&rdquo;</strong> (slug: <code>{category.slug}</code>)?
              </p>
              <p className="text-xs text-slate-400">
                Thao tác này không thể hoàn tác sau khi thực hiện.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5 bg-slate-50/50 dark:bg-slate-800/40">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isBlocked ? 'Đã hiểu & Đóng' : 'Hủy bỏ'}
          </button>
          {!isBlocked && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              id="confirm-delete-category-btn"
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Xóa vĩnh viễn</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
