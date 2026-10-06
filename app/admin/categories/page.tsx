// app/admin/categories/page.tsx — Category Management Page
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Search,
  RefreshCw,
  Edit2,
  Trash2,
  Layers,
  BookOpen,
  ArrowUpDown,
  AlertCircle
} from 'lucide-react';
import { CategoryModal, CategoryItem } from '@/components/admin/categories/CategoryModal';
import { DeleteCategoryModal } from '@/components/admin/categories/DeleteCategoryModal';
import { CategoryIcon } from '@/components/admin/categories/CategoryIcon';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingCategory, setDeletingCategory] = useState<CategoryItem | null>(null);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/categories');
      const data = await res.json();
      if (res.ok && data.success) {
        setCategories(data.categories || []);
      }
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchCategories();
  }, [fetchCategories]);

  const handleOpenCreate = () => {
    setEditingCategory(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setIsModalOpen(true);
  };

  const handleOpenDelete = (cat: CategoryItem) => {
    setDeletingCategory(cat);
    setIsDeleteModalOpen(true);
  };

  const handleSaveSuccess = (saved: CategoryItem) => {
    setCategories((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      if (exists) {
        return prev.map((c) => (c.id === saved.id ? saved : c)).sort((a, b) => (a.order || 0) - (b.order || 0));
      }
      return [...prev, saved].sort((a, b) => (a.order || 0) - (b.order || 0));
    });
  };

  const handleDeleteSuccess = (deletedId: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== deletedId));
  };

  const filteredCategories = categories.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      c.name.toLowerCase().includes(q) ||
      c.slug.toLowerCase().includes(q) ||
      (c.description && c.description.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-xs">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Layers className="w-4.5 h-4.5" />
            </div>
            <h1 className="text-xl font-black text-ink dark:text-slate-100">
              Quản Lý Danh Mục (Categories)
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
            Cấu hình danh mục đề thi, phân cấp cấp độ (Level 1, Level 2, Level 3...), gán biểu tượng và màu sắc chủ đạo hiển thị trên toàn hệ thống.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={fetchCategories}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shadow-2xs"
            title="Tải lại danh sách"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-primary' : ''}`} />
          </button>
          <button
            type="button"
            id="add-category-btn"
            onClick={handleOpenCreate}
            className="px-4 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm Danh Mục</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            id="search-category-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên, slug, mô tả..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all font-medium text-ink dark:text-slate-100 placeholder:text-slate-400 shadow-2xs"
          />
        </div>
        <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
          Tổng cộng: <span className="text-primary font-black">{filteredCategories.length}</span> danh mục
        </div>
      </div>

      {/* Categories Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs" id="categories-table">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4 w-16 text-center">
                  <span className="flex items-center justify-center gap-1">
                    <ArrowUpDown className="w-3 h-3" />
                    <span>Thứ tự</span>
                  </span>
                </th>
                <th className="py-3.5 px-4 w-28">Biểu tượng</th>
                <th className="py-3.5 px-4">Tên & Slug</th>
                <th className="py-3.5 px-4 hidden md:table-cell">Mô tả</th>
                <th className="py-3.5 px-4 text-center w-32">Số bài thi gắn</th>
                <th className="py-3.5 px-4 text-right w-28">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading && categories.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <div className="inline-flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin text-primary" />
                      <span>Đang tải danh sách danh mục...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredCategories.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <BookOpen className="w-8 h-8 stroke-1 text-slate-300" />
                      <span className="font-semibold">Không tìm thấy danh mục nào phù hợp</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCategories.map((cat) => {
                  const testCount = cat.testCount || 0;
                  return (
                    <tr
                      key={cat.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      id={`category-row-${cat.id}`}
                    >
                      {/* Order */}
                      <td className="py-4 px-4 text-center font-mono font-bold text-slate-600 dark:text-slate-300">
                        <span className="w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-800 inline-flex items-center justify-center text-xs">
                          {cat.order ?? 0}
                        </span>
                      </td>

                      {/* Icon & Color */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <CategoryIcon iconName={cat.icon} colorName={cat.color} size="md" />
                          <span className="text-[11px] font-semibold text-slate-400 capitalize hidden sm:inline">
                            {cat.color}
                          </span>
                        </div>
                      </td>

                      {/* Name & Slug */}
                      <td className="py-4 px-4">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-black text-sm text-ink dark:text-slate-100">
                            {cat.name}
                          </span>
                          <span className="font-mono text-[11px] text-primary/80 dark:text-primary-light">
                            /{cat.slug}
                          </span>
                        </div>
                      </td>

                      {/* Description */}
                      <td className="py-4 px-4 hidden md:table-cell max-w-xs text-slate-500 dark:text-slate-400 truncate">
                        {cat.description || <span className="text-slate-300 dark:text-slate-600 italic">Chưa có mô tả</span>}
                      </td>

                      {/* Tests Count */}
                      <td className="py-4 px-4 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black ${
                            testCount > 0
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                          }`}
                        >
                          {testCount} bài thi
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(cat)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            title="Chỉnh sửa danh mục"
                            id={`edit-category-btn-${cat.id}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenDelete(cat)}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              testCount > 0
                                ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/50'
                                : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50'
                            }`}
                            title={testCount > 0 ? `Đang có ${testCount} bài thi sử dụng (Chặn xóa)` : 'Xóa danh mục'}
                            id={`delete-category-btn-${cat.id}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
      </div>

      {/* Info notice about deletion restriction */}
      <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-2xl flex items-start gap-3 text-xs text-slate-500 dark:text-slate-400">
        <AlertCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="text-ink dark:text-slate-200 font-bold">Quy tắc bảo vệ dữ liệu:</strong> Hệ thống tự động ngăn chặn xóa bất kỳ danh mục nào đang có bài thi liên kết. Để xóa danh mục, vui lòng vào trang Quản lý Đề thi để đổi danh mục cho các bài thi tương ứng trước.
        </div>
      </div>

      {/* Create / Edit Modal */}
      <CategoryModal
        isOpen={isModalOpen}
        category={editingCategory}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleSaveSuccess}
      />

      {/* Delete Confirmation Modal */}
      <DeleteCategoryModal
        isOpen={isDeleteModalOpen}
        category={deletingCategory}
        onClose={() => setIsDeleteModalOpen(false)}
        onSuccess={handleDeleteSuccess}
      />
    </div>
  );
}
