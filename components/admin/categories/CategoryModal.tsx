// components/admin/categories/CategoryModal.tsx — Create & Edit Category Modal
'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Loader2,
  GraduationCap,
  Layers,
  Award,
  BookOpen,
  Sparkles,
  Code,
  Shield,
  Zap,
  Compass,
  Brain,
  Calculator,
  Laptop
} from 'lucide-react';
import { slugify } from '@/lib/repository/category-repository';

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  color?: string;
  order?: number;
  description?: string;
  testCount?: number;
}

interface CategoryModalProps {
  isOpen: boolean;
  category: CategoryItem | null; // null for Create, CategoryItem for Edit
  onClose: () => void;
  onSuccess: (saved: CategoryItem) => void;
}

const AVAILABLE_ICONS = [
  { name: 'GraduationCap', icon: GraduationCap, label: 'Tốt nghiệp / Cơ bản' },
  { name: 'Layers', icon: Layers, label: 'Lớp / Phân cấp' },
  { name: 'Award', icon: Award, label: 'Giải thưởng / Nâng cao' },
  { name: 'BookOpen', icon: BookOpen, label: 'Sách giáo khoa' },
  { name: 'Sparkles', icon: Sparkles, label: 'Đặc biệt / Ngôi sao' },
  { name: 'Code', icon: Code, label: 'Lập trình / Code' },
  { name: 'Shield', icon: Shield, label: 'Bảo mật / An toàn' },
  { name: 'Zap', icon: Zap, label: 'Tốc độ / Sức mạnh' },
  { name: 'Compass', icon: Compass, label: 'Định hướng / Khám phá' },
  { name: 'Brain', icon: Brain, label: 'Tư duy / Thuật toán' },
  { name: 'Calculator', icon: Calculator, label: 'Toán tin / Số học' },
  { name: 'Laptop', icon: Laptop, label: 'Phần cứng / Máy tính' }
];

const THEME_COLORS = [
  { name: 'emerald', label: 'Emerald', bg: 'bg-emerald-500', text: 'text-emerald-700', border: 'border-emerald-500' },
  { name: 'indigo', label: 'Indigo', bg: 'bg-indigo-500', text: 'text-indigo-700', border: 'border-indigo-500' },
  { name: 'amber', label: 'Amber', bg: 'bg-amber-500', text: 'text-amber-700', border: 'border-amber-500' },
  { name: 'rose', label: 'Rose', bg: 'bg-rose-500', text: 'text-rose-700', border: 'border-rose-500' },
  { name: 'sky', label: 'Sky', bg: 'bg-sky-500', text: 'text-sky-700', border: 'border-sky-500' },
  { name: 'purple', label: 'Purple', bg: 'bg-purple-500', text: 'text-purple-700', border: 'border-purple-500' },
  { name: 'teal', label: 'Teal', bg: 'bg-teal-500', text: 'text-teal-700', border: 'border-teal-500' },
  { name: 'orange', label: 'Orange', bg: 'bg-orange-500', text: 'text-orange-700', border: 'border-orange-500' },
  { name: 'slate', label: 'Slate', bg: 'bg-slate-500', text: 'text-slate-700', border: 'border-slate-500' }
];

export function CategoryModal({
  isOpen,
  category,
  onClose,
  onSuccess
}: CategoryModalProps) {
  const isEditing = Boolean(category);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [isSlugCustomized, setIsSlugCustomized] = useState(false);
  const [icon, setIcon] = useState('BookOpen');
  const [color, setColor] = useState('indigo');
  const [order, setOrder] = useState(1);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (category) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setName(category.name || '');
      setSlug(category.slug || '');
      setIsSlugCustomized(true);
      setIcon(category.icon || 'BookOpen');
      setColor(category.color || 'indigo');
      setOrder(category.order !== undefined ? category.order : 1);
      setDescription(category.description || '');
    } else {
      setName('');
      setSlug('');
      setIsSlugCustomized(false);
      setIcon('BookOpen');
      setColor('indigo');
      setOrder(1);
      setDescription('');
    }
    setError(null);
  }, [category, isOpen]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setName(newName);
    if (!isSlugCustomized) {
      setSlug(slugify(newName));
    }
  };

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIsSlugCustomized(true);
    setSlug(slugify(e.target.value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Vui lòng nhập tên danh mục.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || slugify(name),
        icon,
        color,
        order: Number(order) || 0,
        description: description.trim()
      };

      const url = isEditing && category ? `/api/admin/categories/${category.id}` : '/api/admin/categories';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Có lỗi xảy ra khi lưu danh mục.');
      }

      onSuccess(data.category);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Có lỗi xảy ra.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-ink dark:text-slate-100">
              {isEditing ? 'Chỉnh Sửa Danh Mục' : 'Thêm Danh Mục Mới'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isEditing ? `Cập nhật thông tin cho danh mục "${category?.name}"` : 'Tạo danh mục mới để phân loại và gom nhóm đề thi'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {error && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs font-semibold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Tên danh mục <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              id="category-name-input"
              value={name}
              onChange={handleNameChange}
              placeholder="VD: Level 1, Tin học Cơ bản, Vật lý..."
              required
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-semibold text-ink dark:text-slate-100 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
            />
          </div>

          {/* Slug */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Slug (Đường dẫn tĩnh)
              </label>
              <button
                type="button"
                onClick={() => {
                  setIsSlugCustomized(false);
                  setSlug(slugify(name));
                }}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                Tự sinh lại từ tên
              </button>
            </div>
            <input
              type="text"
              id="category-slug-input"
              value={slug}
              onChange={handleSlugChange}
              placeholder="vd: level-1, tin-hoc-co-ban"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-700 dark:text-slate-300 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
            />
          </div>

          {/* Order & Color */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Thứ tự sắp xếp (Order)
              </label>
              <input
                type="number"
                id="category-order-input"
                value={order}
                onChange={(e) => setOrder(parseInt(e.target.value, 10) || 0)}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-ink dark:text-slate-100 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Tông màu chủ đạo
              </label>
              <div className="flex items-center gap-1.5 flex-wrap">
                {THEME_COLORS.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setColor(c.name)}
                    className={`w-6 h-6 rounded-full ${c.bg} transition-all cursor-pointer ${
                      color === c.name ? 'ring-2 ring-offset-2 ring-primary scale-110' : 'opacity-70 hover:opacity-100'
                    }`}
                    title={c.label}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Icon Picker */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Chọn Biểu tượng (Icon)
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-36 overflow-y-auto p-1 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700">
              {AVAILABLE_ICONS.map((ic) => {
                const IconComp = ic.icon;
                const isSelected = icon === ic.name;
                return (
                  <button
                    key={ic.name}
                    type="button"
                    onClick={() => setIcon(ic.name)}
                    className={`p-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-primary text-white shadow-xs scale-98'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700'
                    }`}
                  >
                    <IconComp className="w-4 h-4" />
                    <span className="truncate w-full text-center">{ic.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Mô tả ngắn danh mục
            </label>
            <textarea
              rows={2}
              id="category-desc-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="VD: Kiến thức tin học cơ bản, kỹ năng số (Lớp 3 - 5)..."
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-ink dark:text-slate-100 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all resize-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={loading}
              id="save-category-btn"
              className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isEditing ? 'Lưu thay đổi' : 'Tạo danh mục'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
