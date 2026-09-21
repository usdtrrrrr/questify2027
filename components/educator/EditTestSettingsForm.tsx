// components/educator/EditTestSettingsForm.tsx — Form component for editing educator test settings and tags
'use client';

import { useState } from 'react';
import { Save, X, CheckCircle2, ChevronDown } from 'lucide-react';

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export interface EditTestSettingsFormProps {
  test: any;
  onUpdated?: (updatedData: any) => void;
  className?: string;
}

export function EditTestSettingsForm({ test, onUpdated, className = '' }: EditTestSettingsFormProps) {
  const [formData, setFormData] = useState({
    title: test?.title || '',
    description: test?.description || '',
    tags: (Array.isArray(test?.tags) ? test.tags : []) as string[],
    difficulty: test?.difficulty || 'Medium',
    duration: test?.duration || '40m',
    passing_threshold: test?.passing_threshold ?? test?.passingThreshold ?? 75,
    accessCode: test?.accessCode || (Array.isArray(test?.accessCodes) && test.accessCodes[0]?.code) || ''
  });

  const [tagInput, setTagInput] = useState('');
  const [showAllTags, setShowAllTags] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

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
    setSuccessMessage('');

    if (!formData.title.trim()) {
      setError('Please enter a test title.');
      return;
    }

    setSaving(true);

    const finalTags = [...formData.tags];
    const pendingTag = tagInput.trim().replace(/^,+|,+$/g, '');
    if (pendingTag.length > 0 && !finalTags.includes(pendingTag)) {
      finalTags.push(pendingTag);
    }

    const payload = {
      ...formData,
      accessCode: formData.accessCode.trim().toUpperCase(),
      tags: finalTags
    };

    const targetId = test?._id || test?.id;

    try {
      const res = await fetch(`/api/educator/tests/${targetId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (res.ok) {
        setSuccessMessage('Đã lưu thành công');
        setFormData(prev => ({ ...prev, tags: finalTags }));
        setTagInput('');
        if (onUpdated) {
          onUpdated(data.test || payload);
        }
      } else {
        setError(data.error || 'Failed to update test settings.');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while updating test settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6 ${className}`}
    >
      {error && (
        <div className="p-4 bg-danger/10 border border-danger/20 text-danger rounded-xl text-sm font-semibold">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="p-4 bg-success/10 border border-success/20 text-success rounded-xl text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-success" />
          <span>{successMessage}</span>
        </div>
      )}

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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-bold text-ink mb-2">
            Tags / Phân loại
          </label>
          <div className="min-h-[46px] w-full px-3 py-2 bg-white border border-slate-200/90 rounded-xl focus-within:ring-2 focus-within:ring-primary focus-within:border-primary focus-within:shadow-md transition-all duration-200 ease-in-out flex flex-wrap items-center gap-1.5">
            {(formData.tags.length > 5 && !showAllTags
              ? formData.tags.slice(0, 5)
              : formData.tags
            ).map(tag => (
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

            {formData.tags.length > 5 && !showAllTags && (
              <button
                type="button"
                onClick={() => setShowAllTags(true)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer"
              >
                +{formData.tags.length - 5} khác
              </button>
            )}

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

      <div>
        <label className="block text-sm font-bold text-ink mb-2">
          Access Code / Mã truy cập bài thi
        </label>
        <input
          type="text"
          name="accessCode"
          value={formData.accessCode}
          onChange={handleChange}
          placeholder="Để trống nếu là bài thi công khai (Public không cần mã)"
          className="w-full px-4 py-3 bg-white text-ink border border-slate-200/90 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:shadow-md outline-none transition-all duration-200 ease-in-out text-sm font-medium uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal"
        />
        <p className="mt-1.5 text-xs text-slate-500 font-medium">
          Để trống nếu muốn bài thi hiển thị công khai (Public) cho tất cả học sinh. Nếu nhập mã, học sinh sẽ cần nhập mã này để làm bài.
        </p>
      </div>

      <div className="pt-4 border-t border-slate-200/90 flex items-center justify-end">
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-all duration-200 ease-in-out disabled:opacity-50 text-sm shadow-sm cursor-pointer"
        >
          {saving ? (
            <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save Changes
        </button>
      </div>
    </form>
  );
}

export default EditTestSettingsForm;
