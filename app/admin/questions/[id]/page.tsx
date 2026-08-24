'use client';

import { useState, useEffect, use } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import Link from 'next/link';
import { HotspotZone } from '@/lib/types';
import { AnswerConfigurationEditor, validateAndFormatQuestion } from '@/components/AnswerConfigurationEditor';

const CANONICAL_CATEGORIES = [
  'Collaboration',
  'Communication',
  'Content Creation',
  'Digital Citizenship',
  'Information Management',
  'Safety and Security',
  'Technology Basics'
];

export default function EditQuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    question_text: '',
    category: '',
    points: 1,
    explanation: '',
    image_url: '',
    required: false,
    question_type: '',
    levelId: '',
    options: [] as string[],
    correct_answer: [] as string[],
    statements: [] as string[],
    matching_pairs: [] as { sideA: string; sideB: string }[],
    zones: [] as HotspotZone[]
  });

  useEffect(() => {
    const fetchQuestion = async () => {
      try {
        const res = await fetch(`/api/admin/questions/${id}`);
        const data = await res.json();
        
        if (res.ok) {
          const qType = data.question.question_type || 'Unknown';
          let opts = data.question.options || [];
          if (['multiple_true_false', 'matrix_choice'].includes(qType)) {
             if (opts.length === 0) opts = ["True", "False"];
             else if (opts.length === 1) opts = [opts[0], "False"];
             else if (opts.length > 2) opts = opts.slice(0, 2);
          } else if (qType === 'ordering') {
             if (opts.length === 0 && Array.isArray(data.question.correct_answer) && data.question.correct_answer.length > 0) {
               opts = data.question.correct_answer;
             }
          }

          let matchingPairs: { sideA: string; sideB: string }[] = [];
          if (qType === 'matching' && Array.isArray(data.question.correct_answer)) {
            matchingPairs = data.question.correct_answer.map((ans: string) => {
              const parts = ans.split('|');
              return {
                sideA: parts[0] || '',
                sideB: parts.slice(1).join('|') || ''
              };
            });
          }

          setFormData({
            question_text: data.question.question_text || '',
            category: data.question.category || '',
            points: data.question.points || 1,
            explanation: data.question.explanation || '',
            image_url: data.question.image_url || '',
            required: !!data.question.required,
            question_type: qType,
            levelId: data.question.levelId || 'None',
            options: opts,
            correct_answer: data.question.correct_answer || [],
            statements: data.question.statements || [],
            matching_pairs: matchingPairs,
            zones: Array.isArray(data.question.zones) ? data.question.zones : []
          });
        } else {
          setError(data.error || 'Failed to fetch question');
        }
      } catch (err) {
        setError('An error occurred while fetching the question');
      } finally {
        setLoading(false);
      }
    };
    
    fetchQuestion();
  }, [id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox' && name === 'required') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else if (type === 'number') {
      setFormData(prev => ({ ...prev, [name]: Number(value) }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSave = async () => {
    setError('');
    setSaving(true);

    try {
      const validation = validateAndFormatQuestion(formData);
      if (validation.error || !validation.payload) {
        setError(validation.error || 'Validation error');
        setSaving(false);
        return;
      }

      const res = await fetch(`/api/admin/questions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validation.payload)
      });
      
      if (res.ok) {
        alert('Question saved successfully!');
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to save question');
      }
    } catch (err) {
      setError('An error occurred while saving');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-gray-500">
        <div className="w-6 h-6 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin mr-3"></div>
        Loading question editor...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link 
            href="/admin/questions" 
            className="p-2 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-gray-600 shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-2xl font-bold text-[#1E1B4B]">Edit Question</h1>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
        >
          {saving ? (
            <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save Changes
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-6">
        <div className="p-6 border-b border-gray-200 bg-gray-50 flex flex-wrap gap-6">
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Question Type</p>
            <span className="inline-flex items-center px-3 py-1 bg-indigo-100 text-indigo-700 rounded-lg text-sm font-bold capitalize">
              {formData.question_type.replace(/_/g, ' ')}
            </span>
          </div>
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Level ID</p>
            <span className="inline-flex items-center px-3 py-1 bg-gray-200 text-gray-700 rounded-lg text-sm font-bold">
              {formData.levelId}
            </span>
          </div>
          <div className="ml-auto text-right self-center text-sm text-gray-500 italic">
            Note: Type and Level cannot be changed here.
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Question Text</label>
            <textarea
              name="question_text"
              value={formData.question_text}
              onChange={handleChange}
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-y bg-gray-50 focus:bg-white"
              placeholder="Enter the question text here..."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Category</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all bg-gray-50 focus:bg-white"
              >
                <option value="">Select a Category</option>
                {CANONICAL_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Points</label>
              <input
                type="number"
                name="points"
                min="0"
                value={formData.points}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all bg-gray-50 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Image URL (Optional, required for Hotspot)</label>
            <input
              type="text"
              name="image_url"
              value={formData.image_url}
              onChange={handleChange}
              placeholder="https://example.com/image.png"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all bg-gray-50 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Explanation (Optional)</label>
            <textarea
              name="explanation"
              value={formData.explanation}
              onChange={handleChange}
              rows={3}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-y bg-gray-50 focus:bg-white"
              placeholder="Explain the correct answer..."
            />
          </div>

          <div className="flex items-center gap-3 py-2">
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                name="required"
                checked={formData.required}
                onChange={handleChange}
                className="sr-only peer" 
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
            <span className="text-sm font-bold text-gray-700">Required Question</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden p-6 mb-6">
        <h3 className="text-lg font-bold text-[#1E1B4B] mb-4">Answer Configuration</h3>
        <AnswerConfigurationEditor
          data={formData}
          onChange={(updates) => setFormData(prev => ({ ...prev, ...updates }))}
        />
      </div>
    </div>
  );
}
