'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Plus } from 'lucide-react';

const CATEGORIES = [
  'General',
  'Collaboration',
  'Communication',
  'Content Creation',
  'Digital Citizenship',
  'Information Management',
  'Safety and Security',
  'Technology Basics'
];

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export default function NewEducatorTestPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Technology Basics',
    difficulty: 'Medium',
    duration: '40m',
    passing_threshold: 75
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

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

    if (!formData.title.trim()) {
      setError('Please enter a test title.');
      return;
    }

    setSaving(true);

    try {
      const res = await fetch('/api/educator/tests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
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
          className="p-2.5 bg-card border border-border rounded-xl hover:bg-muted transition-all duration-200 ease-in-out text-muted-foreground shadow-sm"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-foreground tracking-tight">Create New Test</h1>
          <p className="text-sm text-muted-foreground font-medium">Define your test details, then add custom questions.</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl text-sm font-semibold">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-card rounded-2xl border border-border shadow-sm p-6 sm:p-8 space-y-6">
        <div>
          <label className="block text-sm font-bold text-foreground mb-2">
            Test Title <span className="text-destructive">*</span>
          </label>
          <input
            type="text"
            name="title"
            required
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g. Fundamentals of Cloud Computing Quiz"
            className="w-full px-4 py-3 bg-background text-foreground border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:shadow-md outline-none transition-all duration-200 ease-in-out text-sm font-medium"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-foreground mb-2">
            Description
          </label>
          <textarea
            name="description"
            rows={3}
            value={formData.description}
            onChange={handleChange}
            placeholder="Provide brief instructions or details about what this test evaluates..."
            className="w-full px-4 py-3 bg-background text-foreground border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:shadow-md outline-none transition-all duration-200 ease-in-out text-sm font-medium resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-bold text-foreground mb-2">
              Category
            </label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:shadow-md outline-none transition-all duration-200 ease-in-out text-sm font-medium bg-background text-foreground"
            >
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat} className="bg-card text-foreground">{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-foreground mb-2">
              Difficulty
            </label>
            <select
              name="difficulty"
              value={formData.difficulty}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:shadow-md outline-none transition-all duration-200 ease-in-out text-sm font-medium bg-background text-foreground"
            >
              {DIFFICULTIES.map(diff => (
                <option key={diff} value={diff} className="bg-card text-foreground">{diff}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-bold text-foreground mb-2">
              Duration
            </label>
            <input
              type="text"
              name="duration"
              value={formData.duration}
              onChange={handleChange}
              placeholder="e.g. 40m, 1h"
              className="w-full px-4 py-3 bg-background text-foreground border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:shadow-md outline-none transition-all duration-200 ease-in-out text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-foreground mb-2">
              Passing Threshold (%)
            </label>
            <input
              type="number"
              name="passing_threshold"
              min="1"
              max="100"
              value={formData.passing_threshold}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-background text-foreground border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary focus:shadow-md outline-none transition-all duration-200 ease-in-out text-sm font-medium"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-border flex items-center justify-end gap-3">
          <Link
            href="/educator"
            className="px-5 py-2.5 text-muted-foreground font-bold hover:bg-muted rounded-xl transition-all duration-200 ease-in-out text-sm"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-primary text-primary-foreground font-bold rounded-xl hover:bg-primary/90 transition-all duration-200 ease-in-out disabled:opacity-50 text-sm shadow-sm"
          >
            {saving ? (
              <div className="w-4 h-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin"></div>
            ) : (
              <Plus className="w-4 h-4" />
            )}
            Create Test & Manage Questions
          </button>
        </div>
      </form>
    </div>
  );
}
