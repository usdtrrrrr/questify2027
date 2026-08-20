'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save } from 'lucide-react';
import Link from 'next/link';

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
  const router = useRouter();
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
    correct_answer: [] as string[]
  });

  useEffect(() => {
    const fetchQuestion = async () => {
      try {
        const res = await fetch(`/api/admin/questions/${id}`);
        const data = await res.json();
        
        if (res.ok) {
          setFormData({
            question_text: data.question.question_text || '',
            category: data.question.category || '',
            points: data.question.points || 1,
            explanation: data.question.explanation || '',
            image_url: data.question.image_url || '',
            required: !!data.question.required,
            question_type: data.question.question_type || 'Unknown',
            levelId: data.question.levelId || 'None',
            options: data.question.options || [],
            correct_answer: data.question.correct_answer || []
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

  const handleOptionChange = (index: number, value: string) => {
    setFormData(prev => {
      const newOptions = [...prev.options];
      const oldVal = newOptions[index];
      newOptions[index] = value;
      
      // Keep correct_answer in sync if the edited option was marked correct
      let newCorrect = [...prev.correct_answer];
      if (newCorrect.includes(oldVal)) {
        newCorrect = newCorrect.map(ans => ans === oldVal ? value : ans);
      }
      
      return { ...prev, options: newOptions, correct_answer: newCorrect };
    });
  };

  const handleAddOption = () => {
    setFormData(prev => ({ 
      ...prev, 
      options: [...prev.options, `Option ${prev.options.length + 1}`] 
    }));
  };

  const handleRemoveOption = (index: number) => {
    setFormData(prev => {
      const optionToRemove = prev.options[index];
      const newOptions = prev.options.filter((_, i) => i !== index);
      const newCorrect = prev.correct_answer.filter(ans => ans !== optionToRemove);
      
      return { ...prev, options: newOptions, correct_answer: newCorrect };
    });
  };

  const handleCorrectAnswerChange = (val: string, checked: boolean, isRadio: boolean) => {
    setFormData(prev => {
      if (isRadio) {
        return { ...prev, correct_answer: [val] };
      } else {
        return {
          ...prev,
          correct_answer: checked 
            ? [...prev.correct_answer, val] 
            : prev.correct_answer.filter(a => a !== val)
        };
      }
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    
    try {
      const payload: any = {
        question_text: formData.question_text,
        category: formData.category,
        points: formData.points,
        explanation: formData.explanation,
        image_url: formData.image_url,
        required: formData.required
      };

      if (['single_choice', 'multiple_choice'].includes(formData.question_type)) {
        payload.options = formData.options;
        payload.correct_answer = formData.correct_answer;
      }

      const res = await fetch(`/api/admin/questions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        alert('Question saved successfully!');
        // Keep user on the page so they can continue editing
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
            <label className="block text-sm font-bold text-gray-700 mb-2">Image URL (Optional)</label>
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
        
        {['single_choice', 'multiple_choice'].includes(formData.question_type) ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-gray-700">Options</span>
              <button 
                onClick={handleAddOption}
                className="text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
              >
                + Add Option
              </button>
            </div>
            {formData.options.length === 0 && (
              <p className="text-sm text-gray-500 italic">No options added yet.</p>
            )}
            {formData.options.map((opt, i) => {
              const isCorrect = formData.correct_answer.includes(opt);
              const isRadio = formData.question_type === 'single_choice';
              
              return (
                <div key={i} className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
                  <div className="flex items-center justify-center shrink-0">
                    <input 
                      type={isRadio ? "radio" : "checkbox"} 
                      name="correct_answer_select"
                      checked={isCorrect}
                      onChange={(e) => handleCorrectAnswerChange(opt, e.target.checked, isRadio)}
                      className={`w-5 h-5 cursor-pointer text-indigo-600 ${isRadio ? '' : 'rounded'} focus:ring-indigo-500`} 
                    />
                  </div>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => handleOptionChange(i, e.target.value)}
                    className="flex-1 bg-white px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
                    placeholder={`Option ${i + 1}`}
                  />
                  <button 
                    onClick={() => handleRemoveOption(i)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0"
                    title="Remove option"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center border-dashed border-2 rounded-xl">
            <p className="text-gray-500">
              Editing for <span className="font-bold text-indigo-600 capitalize">{formData.question_type.replace(/_/g, ' ')}</span> coming in the next step
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
