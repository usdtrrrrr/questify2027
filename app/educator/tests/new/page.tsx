'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Plus, X, ChevronDown, BookOpen, CheckSquare, Zap, AlertCircle, Sparkles, Loader2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { AlertModal } from '@/components/shared/AlertModal';
import { TestCategorySelect } from '@/components/shared/TestCategorySelect';

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export default function NewEducatorTestPage() {
  const router = useRouter();
  const { t } = useLanguage();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    testCategory: '',
    tags: [] as string[],
    difficulty: 'Medium',
    duration: '40m',
    passing_threshold: 75,
    accessCode: '',
    allowedModes: ['train', 'test'] as string[]
  });

  const [tagInput, setTagInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [generatingCode, setGeneratingCode] = useState(false);

  const handleGenerateCode = async () => {
    setGeneratingCode(true);
    setError('');
    try {
      const res = await fetch('/api/tests/generate-passcode');
      const data = await res.json();
      if (data.passcode) {
        setFormData(prev => ({ ...prev, accessCode: data.passcode }));
      }
    } catch {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      setFormData(prev => ({ ...prev, accessCode: code }));
    } finally {
      setGeneratingCode(false);
    }
  };
  const [modeError, setModeError] = useState('');
  const [alertModal, setAlertModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type?: 'warning' | 'error' | 'info' | 'success';
  }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'warning'
  });

  const handleModeToggle = (mode: 'train' | 'test' | 'perfect') => {
    const current = formData.allowedModes || ['test'];
    const isCurrentlyChecked = current.includes(mode);

    // Validation: prevent deselecting all modes
    if (isCurrentlyChecked && current.length === 1) {
      const warningMsg = t(
        'educator.atLeastOneModeRequired',
        undefined,
        'At least one mode (Train, Test, or Perfect Mode) must be selected.'
      );
      setModeError(warningMsg);
      setError(warningMsg);
      setAlertModal({
        isOpen: true,
        title: t('common.warning', undefined, 'Warning'),
        message: warningMsg,
        type: 'warning'
      });
      return;
    }

    setModeError('');
    setError('');

    const updated = isCurrentlyChecked
      ? current.filter(m => m !== mode)
      : [...current, mode];

    setFormData(prev => ({
      ...prev,
      allowedModes: updated
    }));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const cleanTag = tagInput.trim().replace(/^,+|,+$/g, '');
      if (cleanTag.length > 0 && !formData.tags.includes(cleanTag)) {
        setFormData(prev => ({
          ...prev,
          tags: [...prev.tags, cleanTag]
        }));
        setTagInput('');
      }
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tagToRemove)
    }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setModeError('');

    if (!formData.title.trim()) {
      setError('Please enter a test title.');
      return;
    }

    if (!formData.allowedModes || formData.allowedModes.length === 0) {
      const warningMsg = t(
        'educator.atLeastOneModeRequired',
        undefined,
        'At least one mode (Train, Test, or Perfect Mode) must be selected.'
      );
      setError(warningMsg);
      setModeError(warningMsg);
      setAlertModal({
        isOpen: true,
        title: t('common.warning', undefined, 'Warning'),
        message: warningMsg,
        type: 'warning'
      });
      return;
    }

    setSaving(true);

    const finalTags = [...formData.tags];
    const pendingTag = tagInput.trim().replace(/^,+|,+$/g, '');
    if (pendingTag.length > 0 && !finalTags.includes(pendingTag)) {
      finalTags.push(pendingTag);
    }

    try {
      const res = await fetch('/api/educator/tests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          accessCode: formData.accessCode.trim().toUpperCase(),
          tags: finalTags
        })
      });

      const data = await res.json();

      if (res.ok && data.test?._id) {
        router.push(`/educator/tests/${data.test._id}`);
      } else {
        setError(data.error || 'Failed to create test.');
        setSaving(false);
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while creating the test.');
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto pb-16">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/educator"
          className="p-2.5 bg-white border border-slate-200/90 rounded-xl hover:bg-slate-50 transition-all duration-200 ease-in-out text-slate-500 shadow-sm"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-ink tracking-tight">Create New Test</h1>
          <p className="text-sm text-slate-500 font-medium">Define your test details, then add custom questions.</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-danger/10 border border-danger/20 text-danger rounded-xl text-sm font-semibold">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
        <div>
          <label className="block text-sm font-bold text-ink mb-2">
            Test Title <span className="text-danger">*</span>
          </label>
          <input
            type="text"
            name="title"
            required
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g. Fundamentals of Cloud Computing Quiz"
            className="w-full px-4 py-3 bg-white text-ink border border-slate-200/90 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:shadow-md outline-none transition-all duration-200 ease-in-out text-sm font-medium"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-ink mb-2">
            Description
          </label>
          <textarea
            name="description"
            rows={3}
            value={formData.description}
            onChange={handleChange}
            placeholder="Provide brief instructions or details about what this test evaluates..."
            className="w-full px-4 py-3 bg-white text-ink border border-slate-200/90 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:shadow-md outline-none transition-all duration-200 ease-in-out text-sm font-medium resize-y"
          />
        </div>

        <TestCategorySelect
          value={formData.testCategory}
          onChange={(val) => setFormData(prev => ({ ...prev, testCategory: val }))}
          id="new-test-category"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-bold text-ink mb-2">
              Tags / Phân loại
            </label>
            <div className="min-h-[46px] w-full px-3 py-2 bg-white border border-slate-200/90 rounded-xl focus-within:ring-2 focus-within:ring-primary focus-within:border-primary focus-within:shadow-md transition-all duration-200 ease-in-out flex flex-wrap items-center gap-1.5">
              {formData.tags.map(tag => (
                <span
                  key={tag}
                  className="bg-primary/10 text-primary px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="hover:bg-primary/20 rounded p-0.5 transition-colors cursor-pointer text-primary"
                    aria-label={`Xóa tag ${tag}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder={formData.tags.length === 0 ? 'Gõ tag và Enter...' : ''}
                className="flex-1 min-w-[120px] outline-none bg-transparent text-sm font-medium text-ink placeholder:text-slate-400 py-0.5"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-ink mb-2">
              Difficulty
            </label>
            <div className="relative">
              <select
                name="difficulty"
                value={formData.difficulty}
                onChange={handleChange}
                className="w-full px-4 py-3 pr-10 border border-slate-200/90 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:shadow-md outline-none transition-all duration-200 ease-in-out text-sm font-medium bg-white text-ink appearance-none cursor-pointer"
              >
                {DIFFICULTIES.map(diff => (
                  <option key={diff} value={diff} className="bg-white text-ink">{diff}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-bold text-ink mb-2">
              Duration
            </label>
            <input
              type="text"
              name="duration"
              value={formData.duration}
              onChange={handleChange}
              placeholder="e.g. 40m, 1h"
              className="w-full px-4 py-3 bg-white text-ink border border-slate-200/90 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:shadow-md outline-none transition-all duration-200 ease-in-out text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-ink mb-2">
              Passing Threshold (%)
            </label>
            <input
              type="number"
              name="passing_threshold"
              min="1"
              max="100"
              value={formData.passing_threshold}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-white text-ink border border-slate-200/90 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:shadow-md outline-none transition-all duration-200 ease-in-out text-sm font-medium"
            />
          </div>
        </div>

        {/* Allowed Modes Configuration */}
        <div className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200">
          <div className="mb-3">
            <label className="block text-sm font-bold text-ink">
              Chế độ làm bài cho phép (Allowed Modes)
            </label>
            <p className="text-xs text-slate-500 mt-0.5">
              Chọn các chế độ học sinh được phép sử dụng khi mở bài thi này (ít nhất 1 chế độ).
            </p>
            {modeError && (
              <div className="mt-2.5 p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>{modeError}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Train Mode */}
            <div
              onClick={() => handleModeToggle('train')}
              className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 select-none ${
                (formData.allowedModes || []).includes('train')
                  ? 'border-emerald-500 bg-emerald-50/40 text-emerald-900 shadow-sm'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <BookOpen className={`w-4 h-4 ${(formData.allowedModes || []).includes('train') ? 'text-emerald-600' : 'text-slate-400'}`} />
                  <span className="font-bold text-sm">Luyện tập (Train)</span>
                </div>
                <input
                  type="checkbox"
                  checked={(formData.allowedModes || []).includes('train')}
                  onChange={() => {}}
                  className="w-4 h-4 rounded text-emerald-600 accent-emerald-600 cursor-pointer pointer-events-none"
                />
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Làm bài không giới hạn thời gian, có giải thích và kết quả từng câu ngay lập tức.
              </p>
            </div>

            {/* Test Mode */}
            <div
              onClick={() => handleModeToggle('test')}
              className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 select-none ${
                (formData.allowedModes || []).includes('test')
                  ? 'border-indigo-500 bg-indigo-50/40 text-indigo-900 shadow-sm'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <CheckSquare className={`w-4 h-4 ${(formData.allowedModes || []).includes('test') ? 'text-indigo-600' : 'text-slate-400'}`} />
                  <span className="font-bold text-sm">Thi chuẩn (Test)</span>
                </div>
                <input
                  type="checkbox"
                  checked={(formData.allowedModes || []).includes('test')}
                  onChange={() => {}}
                  className="w-4 h-4 rounded text-indigo-600 accent-indigo-600 cursor-pointer pointer-events-none"
                />
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Thi tính điểm chính thức với đếm ngược thời gian, chỉ hiển thị kết quả sau khi nộp bài.
              </p>
            </div>

            {/* Perfect Mode */}
            <div
              onClick={() => handleModeToggle('perfect')}
              className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 select-none ${
                (formData.allowedModes || []).includes('perfect')
                  ? 'border-amber-500 bg-amber-50/40 text-amber-900 shadow-sm'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <Zap className={`w-4 h-4 ${(formData.allowedModes || []).includes('perfect') ? 'text-amber-500' : 'text-slate-400'}`} />
                  <span className="font-bold text-sm">Hoàn hảo (Perfect)</span>
                </div>
                <input
                  type="checkbox"
                  checked={(formData.allowedModes || []).includes('perfect')}
                  onChange={() => {}}
                  className="w-4 h-4 rounded text-amber-500 accent-amber-500 cursor-pointer pointer-events-none"
                />
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Thử thách trả lời đúng liên tiếp, chỉ hoàn thành bài thi khi đạt độ chính xác tối đa.
              </p>
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-bold text-ink">
              Access Code / Mã truy cập bài thi
            </label>
            <button
              type="button"
              onClick={handleGenerateCode}
              disabled={generatingCode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/5 rounded-lg border border-primary/20 hover:border-primary/40 transition-colors cursor-pointer disabled:opacity-50"
              title="Tự động tạo mã ngẫu nhiên chưa tồn tại"
            >
              {generatingCode ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              )}
              <span>{generatingCode ? "Đang tạo..." : "Tạo mã ngẫu nhiên"}</span>
            </button>
          </div>
          <input
            type="text"
            name="accessCode"
            value={formData.accessCode}
            onChange={handleChange}
            placeholder="Để trống nếu là bài thi công khai (Public không cần mã)"
            className="w-full px-4 py-3 bg-white text-ink border border-slate-200/90 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:shadow-md outline-none transition-all duration-200 ease-in-out text-sm font-mono font-bold uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal"
          />
          <p className="mt-1.5 text-xs text-slate-500 font-medium">
            Để trống nếu muốn bài thi hiển thị công khai (Public). Nếu nhập mã, học sinh sẽ cần nhập mã này để làm bài. Mỗi bài thi phải có passcode duy nhất.
          </p>
        </div>

        <div className="pt-4 border-t border-slate-200/90 flex items-center justify-end gap-3">
          <Link
            href="/educator"
            className="px-5 py-2.5 text-slate-500 font-bold hover:bg-slate-50 rounded-xl transition-all duration-200 ease-in-out text-sm"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-all duration-200 ease-in-out disabled:opacity-50 text-sm shadow-sm cursor-pointer"
          >
            {saving ? (
              <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
            ) : (
              <Plus className="w-4 h-4" />
            )}
            Create Test & Manage Questions
          </button>
        </div>
      </form>

      {/* Warning/Alert Modal */}
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal(prev => ({ ...prev, isOpen: false }))}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
      />
    </div>
  );
}
