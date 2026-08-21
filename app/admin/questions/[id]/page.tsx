'use client';

import { useState, useEffect, useRef, use } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, ArrowLeftRight, ArrowUp, ArrowDown, CheckSquare, Square, Trash2, Crosshair, Plus } from 'lucide-react';
import Link from 'next/link';
import { HotspotZone } from '@/lib/types';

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
    correct_answer: [] as string[],
    statements: [] as string[],
    matching_pairs: [] as { sideA: string; sideB: string }[],
    zones: [] as HotspotZone[]
  });

  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [currentDraw, setCurrentDraw] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);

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

  const handleToggleLabelChange = (index: number, value: string) => {
    setFormData(prev => {
      const newOptions = [...prev.options];
      const oldVal = newOptions[index];
      newOptions[index] = value;
      
      // Update correct_answer mapping for statements
      const newCorrect = prev.correct_answer.map(ans => ans === oldVal ? value : ans);
      
      return { ...prev, options: newOptions, correct_answer: newCorrect };
    });
  };

  const handleStatementChange = (index: number, value: string) => {
    setFormData(prev => {
      const newStatements = [...prev.statements];
      newStatements[index] = value;
      return { ...prev, statements: newStatements };
    });
  };

  const handleAddStatement = () => {
    setFormData(prev => ({
      ...prev,
      statements: [...prev.statements, `Statement ${prev.statements.length + 1}`],
      correct_answer: [...prev.correct_answer, prev.options[0] || ''] // Default to first toggle option
    }));
  };

  const handleRemoveStatement = (index: number) => {
    setFormData(prev => {
      const newStatements = prev.statements.filter((_, i) => i !== index);
      const newCorrect = prev.correct_answer.filter((_, i) => i !== index);
      return { ...prev, statements: newStatements, correct_answer: newCorrect };
    });
  };

  const handleStatementCorrectChange = (index: number, val: string) => {
    setFormData(prev => {
      const newCorrect = [...prev.correct_answer];
      newCorrect[index] = val;
      return { ...prev, correct_answer: newCorrect };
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

  const handleMatchingPairChange = (index: number, field: 'sideA' | 'sideB', value: string) => {
    setFormData(prev => {
      const newPairs = [...prev.matching_pairs];
      newPairs[index] = { ...newPairs[index], [field]: value };
      return { ...prev, matching_pairs: newPairs };
    });
  };

  const handleAddMatchingPair = () => {
    setFormData(prev => ({
      ...prev,
      matching_pairs: [...prev.matching_pairs, { sideA: '', sideB: '' }]
    }));
  };

  const handleRemoveMatchingPair = (index: number) => {
    setFormData(prev => {
      const newPairs = prev.matching_pairs.filter((_, i) => i !== index);
      return { ...prev, matching_pairs: newPairs };
    });
  };

  const handleOrderingItemChange = (index: number, value: string) => {
    setFormData(prev => {
      const newOptions = [...prev.options];
      newOptions[index] = value;
      return { ...prev, options: newOptions, correct_answer: newOptions };
    });
  };

  const handleAddOrderingItem = () => {
    setFormData(prev => {
      const newOptions = [...prev.options, `Step ${prev.options.length + 1}`];
      return { ...prev, options: newOptions, correct_answer: newOptions };
    });
  };

  const handleRemoveOrderingItem = (index: number) => {
    setFormData(prev => {
      const newOptions = prev.options.filter((_, i) => i !== index);
      return { ...prev, options: newOptions, correct_answer: newOptions };
    });
  };

  const handleMoveOrderingItem = (index: number, direction: 'up' | 'down') => {
    setFormData(prev => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.options.length) return prev;
      const newOptions = [...prev.options];
      const [moved] = newOptions.splice(index, 1);
      newOptions.splice(targetIndex, 0, moved);
      return { ...prev, options: newOptions, correct_answer: newOptions };
    });
  };

  // Hotspot Handlers
  const handleAddZone = () => {
    const newZone: HotspotZone = {
      id: `zone_${Date.now()}`,
      label: `Target ${formData.zones.length + 1}`,
      x: 10,
      y: 10,
      width: 25,
      height: 15,
      isCorrect: formData.zones.length === 0
    };
    setFormData(prev => ({
      ...prev,
      zones: [...prev.zones, newZone]
    }));
    setSelectedZoneId(newZone.id);
  };

  const handleUpdateZone = (zoneId: string, updates: Partial<HotspotZone>) => {
    setFormData(prev => ({
      ...prev,
      zones: prev.zones.map(z => z.id === zoneId ? { ...z, ...updates } : z)
    }));
  };

  const handleRemoveZone = (zoneId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFormData(prev => ({
      ...prev,
      zones: prev.zones.filter(z => z.id !== zoneId)
    }));
    if (selectedZoneId === zoneId) {
      setSelectedZoneId(null);
    }
  };

  const handleToggleZoneCorrect = (zoneId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFormData(prev => ({
      ...prev,
      zones: prev.zones.map(z => z.id === zoneId ? { ...z, isCorrect: !z.isCorrect } : z)
    }));
  };

  // Drag-to-draw handlers on the image
  const getRelativeCoordinates = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageContainerRef.current) return { x: 0, y: 0 };
    const rect = imageContainerRef.current.getBoundingClientRect();
    const clientX = e.clientX;
    const clientY = e.clientY;
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const handleMouseDownImage = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only trigger if clicking on the background container or image, not directly on an existing zone
    if ((e.target as HTMLElement).closest('[data-hotspot-zone="true"]')) {
      return;
    }
    const coords = getRelativeCoordinates(e);
    setIsDrawing(true);
    setDrawStart(coords);
    setCurrentDraw({ x: coords.x, y: coords.y, width: 0, height: 0 });
    setSelectedZoneId(null);
  };

  const handleMouseMoveImage = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDrawing || !drawStart) return;
    const current = getRelativeCoordinates(e);
    const x = Math.min(drawStart.x, current.x);
    const y = Math.min(drawStart.y, current.y);
    const width = Math.abs(current.x - drawStart.x);
    const height = Math.abs(current.y - drawStart.y);
    setCurrentDraw({ x, y, width, height });
  };

  const handleMouseUpImage = () => {
    if (isDrawing && currentDraw) {
      // Minimum box size threshold (1% width/height) to prevent accidental clicks creating tiny invisible zones
      if (currentDraw.width >= 1.5 && currentDraw.height >= 1.5) {
        const newZone: HotspotZone = {
          id: `zone_${Date.now()}`,
          label: `Target ${formData.zones.length + 1}`,
          x: currentDraw.x,
          y: currentDraw.y,
          width: currentDraw.width,
          height: currentDraw.height,
          isCorrect: formData.zones.length === 0 // Default to correct if first zone
        };
        setFormData(prev => ({
          ...prev,
          zones: [...prev.zones, newZone]
        }));
        setSelectedZoneId(newZone.id);
      }
    }
    setIsDrawing(false);
    setDrawStart(null);
    setCurrentDraw(null);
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
        required: formData.required,
        question_type: formData.question_type
      };

      if (['single_choice', 'multiple_choice'].includes(formData.question_type)) {
        payload.options = formData.options;
        payload.correct_answer = formData.correct_answer;
      } else if (['multiple_true_false', 'matrix_choice'].includes(formData.question_type)) {
        payload.options = formData.options.slice(0, 2);
        payload.statements = formData.statements;
        payload.correct_answer = formData.correct_answer;
      } else if (formData.question_type === 'matching') {
        if (formData.matching_pairs.length === 0) {
          setError('At least one matching pair is required.');
          setSaving(false);
          return;
        }

        const sideASet = new Set<string>();
        for (let i = 0; i < formData.matching_pairs.length; i++) {
          const pair = formData.matching_pairs[i];
          const a = pair.sideA.trim();
          const b = pair.sideB.trim();
          if (!a || !b) {
            setError(`Pair #${i + 1} has an empty Side A or Side B.`);
            setSaving(false);
            return;
          }
          if (sideASet.has(a)) {
            setError(`Duplicate Side A: "${a}". Ambiguous pairing.`);
            setSaving(false);
            return;
          }
          sideASet.add(a);
        }

        payload.options = [];
        payload.correct_answer = formData.matching_pairs.map(p => `${p.sideA.trim()}|${p.sideB.trim()}`);
      } else if (formData.question_type === 'ordering') {
        if (formData.options.length < 2) {
          setError('Ordering questions require at least 2 items.');
          setSaving(false);
          return;
        }

        if (formData.options.some(item => !item.trim())) {
          setError('Ordering items cannot be empty.');
          setSaving(false);
          return;
        }

        const trimmedItems = formData.options.map(item => item.trim());
        payload.options = trimmedItems;
        payload.correct_answer = trimmedItems;
      } else if (formData.question_type === 'hotspot') {
        if (!formData.image_url || !formData.image_url.trim()) {
          setError('Hotspot questions require an Image URL.');
          setSaving(false);
          return;
        }

        if (formData.zones.length === 0) {
          setError('Hotspot questions require at least one target zone.');
          setSaving(false);
          return;
        }

        const hasCorrect = formData.zones.some(z => !!z.isCorrect);
        if (!hasCorrect) {
          setError('At least one zone must have isCorrect: true.');
          setSaving(false);
          return;
        }

        payload.zones = formData.zones.map(z => ({
          id: z.id,
          label: z.label.trim() || 'Target Zone',
          x: Number(z.x),
          y: Number(z.y),
          width: Number(z.width),
          height: Number(z.height),
          isCorrect: !!z.isCorrect
        }));
        payload.options = [];
        payload.correct_answer = [];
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
        ) : ['multiple_true_false', 'matrix_choice'].includes(formData.question_type) ? (
          <div className="space-y-6">
            <div>
              <span className="text-sm font-bold text-gray-700 block mb-2">Toggle Labels (Exactly 2 required)</span>
              <div className="flex gap-4">
                {[0, 1].map((index) => (
                  <input
                    key={index}
                    type="text"
                    value={formData.options[index] || ''}
                    onChange={(e) => handleToggleLabelChange(index, e.target.value)}
                    className="flex-1 bg-white px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
                    placeholder={`Label ${index + 1}`}
                  />
                ))}
              </div>
            </div>
            
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-gray-700">Statements</span>
                <button 
                  onClick={handleAddStatement}
                  className="text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
                >
                  + Add Statement
                </button>
              </div>
              {formData.statements.length === 0 && (
                <p className="text-sm text-gray-500 italic">No statements added yet.</p>
              )}
              <div className="space-y-3">
                {formData.statements.map((stmt, i) => (
                  <div key={i} className="flex flex-col md:flex-row items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
                    <input
                      type="text"
                      value={stmt}
                      onChange={(e) => handleStatementChange(i, e.target.value)}
                      className="flex-1 bg-white px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm w-full"
                      placeholder={`Statement ${i + 1}`}
                    />
                    <div className="flex items-center gap-2 w-full md:w-auto">
                      <select
                        value={formData.correct_answer[i] || ''}
                        onChange={(e) => handleStatementCorrectChange(i, e.target.value)}
                        className="bg-white px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm flex-1 md:w-48"
                      >
                        <option value="" disabled>Select correct answer</option>
                        {[0, 1].map((optIndex) => (
                          <option key={optIndex} value={formData.options[optIndex] || ''}>
                            {formData.options[optIndex] || `Label ${optIndex + 1}`}
                          </option>
                        ))}
                      </select>
                      <button 
                        onClick={() => handleRemoveStatement(i)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0"
                        title="Remove statement"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : formData.question_type === 'matching' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <span className="text-sm font-bold text-gray-700 block">Matching Pairs (Side A ↔ Side B)</span>
                <span className="text-xs text-gray-500">Neutral paired text. Both sides must be filled, and each Side A must be unique.</span>
              </div>
              <button 
                type="button"
                onClick={handleAddMatchingPair}
                className="text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
              >
                + Add Pair
              </button>
            </div>
            
            {formData.matching_pairs.length === 0 && (
              <p className="text-sm text-gray-500 italic">No matching pairs added yet. Click &quot;+ Add Pair&quot; to add one.</p>
            )}
            
            <div className="space-y-3">
              {formData.matching_pairs.map((pair, i) => (
                <div key={i} className="flex flex-col md:flex-row items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
                  <div className="flex-1 w-full">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
                      Side A ({i + 1})
                    </label>
                    <input
                      type="text"
                      value={pair.sideA}
                      onChange={(e) => handleMatchingPairChange(i, 'sideA', e.target.value)}
                      className="w-full bg-white px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
                      placeholder="e.g. Term or Concept"
                    />
                  </div>

                  <div className="shrink-0 flex items-center justify-center pt-0 md:pt-5 text-gray-400">
                    <ArrowLeftRight className="w-5 h-5" />
                  </div>

                  <div className="flex-[2] w-full">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">
                      Side B ({i + 1})
                    </label>
                    <input
                      type="text"
                      value={pair.sideB}
                      onChange={(e) => handleMatchingPairChange(i, 'sideB', e.target.value)}
                      className="w-full bg-white px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
                      placeholder="e.g. Definition or Description"
                    />
                  </div>

                  <div className="pt-0 md:pt-5 shrink-0 self-end md:self-auto">
                    <button 
                      type="button"
                      onClick={() => handleRemoveMatchingPair(i)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Remove pair"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : formData.question_type === 'ordering' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-1">
              <div>
                <span className="text-sm font-bold text-gray-700 block">Sequence Items (Correct Order)</span>
                <p className="text-xs text-amber-600 font-medium mt-0.5">
                  This order IS the correct answer — the player will see these items shuffled.
                </p>
              </div>
              <button 
                type="button"
                onClick={handleAddOrderingItem}
                className="text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
              >
                + Add Item
              </button>
            </div>
            
            {formData.options.length === 0 && (
              <p className="text-sm text-gray-500 italic">No sequence items added yet. Click &quot;+ Add Item&quot; to add one.</p>
            )}
            
            <div className="space-y-3">
              {formData.options.map((item, i) => (
                <div key={i} className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
                  <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 text-xs font-bold shrink-0">
                    {i + 1}
                  </div>
                  
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => handleOrderingItemChange(i, e.target.value)}
                    className="flex-1 bg-white px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
                    placeholder={`Step / Item ${i + 1}`}
                  />

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMoveOrderingItem(i, 'up')}
                      disabled={i === 0}
                      className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-500 rounded-lg transition-colors"
                      title="Move up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveOrderingItem(i, 'down')}
                      disabled={i === formData.options.length - 1}
                      className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-500 rounded-lg transition-colors"
                      title="Move down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleRemoveOrderingItem(i)}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Remove item"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : formData.question_type === 'hotspot' ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
              <div>
                <span className="text-sm font-bold text-gray-700 block">Hotspot Target Zones</span>
                <p className="text-xs text-indigo-600 font-medium mt-0.5">
                  Click and drag across the image below to draw a new target zone, or click any zone to select and edit it.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddZone}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg font-bold text-xs transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Default Zone
                </button>
              </div>
            </div>

            {/* Validation Notice if no correct zone */}
            {!formData.zones.some(z => !!z.isCorrect) && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-medium">
                ⚠️ At least one zone must have <strong>isCorrect: true</strong> marked as the correct answer.
              </div>
            )}

            {/* Visual Canvas + Sidebar Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* Image Canvas */}
              <div className="lg:col-span-2 space-y-2">
                <div className="flex items-center justify-between text-xs text-gray-500 font-medium px-1">
                  <span>Interactive Canvas ({formData.zones.length} zones)</span>
                  <span className="text-indigo-600">Drag to draw new zone</span>
                </div>

                {formData.image_url ? (
                  <div
                    ref={imageContainerRef}
                    onMouseDown={handleMouseDownImage}
                    onMouseMove={handleMouseMoveImage}
                    onMouseUp={handleMouseUpImage}
                    className="relative w-full overflow-hidden rounded-2xl border-2 border-indigo-200 shadow-sm bg-gray-100 cursor-crosshair select-none"
                    style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
                  >
                    <img
                      src={formData.image_url}
                      alt="Hotspot Question Canvas"
                      className="w-full h-auto block pointer-events-none select-none"
                      draggable={false}
                    />

                    {/* Existing Target Zones Overlaid */}
                    {formData.zones.map((zone, idx) => {
                      const isSelected = selectedZoneId === zone.id;
                      return (
                        <div
                          key={zone.id}
                          data-hotspot-zone="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedZoneId(zone.id);
                          }}
                          className={`absolute transition-all cursor-pointer group rounded-md flex items-start justify-between p-1 select-none ${
                            zone.isCorrect
                              ? isSelected
                                ? 'border-4 border-emerald-500 bg-emerald-500/35 z-30 ring-2 ring-emerald-300'
                                : 'border-2 border-emerald-500 bg-emerald-500/20 hover:bg-emerald-500/30 z-10'
                              : isSelected
                                ? 'border-4 border-indigo-600 bg-indigo-600/35 z-30 ring-2 ring-indigo-300'
                                : 'border-2 border-dashed border-indigo-400 bg-indigo-400/15 hover:bg-indigo-400/25 z-10'
                          }`}
                          style={{
                            left: `${zone.x}%`,
                            top: `${zone.y}%`,
                            width: `${zone.width}%`,
                            height: `${zone.height}%`
                          }}
                          title={`${zone.label || `Zone ${idx + 1}`} (${zone.isCorrect ? 'Correct Answer' : 'Distractor'})`}
                        >
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded leading-none truncate max-w-[85%] select-none ${
                              zone.isCorrect
                                ? 'bg-emerald-600 text-white'
                                : 'bg-indigo-600 text-white'
                            }`}
                          >
                            {zone.label || `#${idx + 1}`}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => handleRemoveZone(zone.id, e)}
                            className="opacity-0 group-hover:opacity-100 hover:bg-red-600 hover:text-white bg-white/90 text-red-600 rounded p-0.5 shadow-sm transition-all"
                            title="Delete Zone"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}

                    {/* Active Drag-To-Draw Box Preview */}
                    {isDrawing && currentDraw && (
                      <div
                        className="absolute border-2 border-dashed border-indigo-600 bg-indigo-500/30 pointer-events-none z-40 rounded"
                        style={{
                          left: `${currentDraw.x}%`,
                          top: `${currentDraw.y}%`,
                          width: `${currentDraw.width}%`,
                          height: `${currentDraw.height}%`
                        }}
                      />
                    )}
                  </div>
                ) : (
                  <div className="p-12 text-center border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50">
                    <Crosshair className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-gray-700">No Image URL specified</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Enter an Image URL in the question settings above to view and draw hotspot zones.
                    </p>
                  </div>
                )}
              </div>

              {/* Zone Inspector & Editor Panel */}
              <div className="space-y-4 bg-gray-50 p-4 rounded-2xl border border-gray-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center justify-between">
                  <span>Selected Zone Inspector</span>
                  {selectedZoneId && (
                    <button
                      type="button"
                      onClick={() => setSelectedZoneId(null)}
                      className="text-gray-400 hover:text-gray-600 text-[11px] font-normal"
                    >
                      Deselect
                    </button>
                  )}
                </h4>

                {(() => {
                  const selectedZone = formData.zones.find(z => z.id === selectedZoneId);
                  if (!selectedZone) {
                    return (
                      <div className="py-8 text-center text-xs text-gray-500">
                        <p>Click on any zone in the image or list below to inspect and configure its label and correctness.</p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-bold text-gray-700 block mb-1">Zone Label</label>
                        <input
                          type="text"
                          value={selectedZone.label}
                          onChange={(e) => handleUpdateZone(selectedZone.id, { label: e.target.value })}
                          className="w-full bg-white px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                          placeholder="e.g. URL, Search bar"
                        />
                      </div>

                      <div className="pt-2 border-t border-gray-200">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={!!selectedZone.isCorrect}
                            onChange={(e) => handleUpdateZone(selectedZone.id, { isCorrect: e.target.checked })}
                            className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 border-gray-300"
                          />
                          <span className="text-sm font-bold text-gray-800">
                            Correct Target Zone (Answer)
                          </span>
                        </label>
                        <p className="text-[11px] text-gray-500 mt-1 pl-6">
                          When checked, player clicking this area receives credit.
                        </p>
                      </div>

                      {/* Numeric Coordinates Fallback / Fine-Tuning */}
                      <div className="pt-2 border-t border-gray-200 space-y-2">
                        <span className="text-xs font-bold text-gray-700 block">Position & Size (%)</span>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-gray-500 text-[10px] block">X (Left)</span>
                            <input
                              type="number"
                              step="0.1"
                              value={Number(selectedZone.x.toFixed(2))}
                              onChange={(e) => handleUpdateZone(selectedZone.id, { x: Number(e.target.value) })}
                              className="w-full bg-white px-2 py-1 border border-gray-300 rounded text-xs"
                            />
                          </div>
                          <div>
                            <span className="text-gray-500 text-[10px] block">Y (Top)</span>
                            <input
                              type="number"
                              step="0.1"
                              value={Number(selectedZone.y.toFixed(2))}
                              onChange={(e) => handleUpdateZone(selectedZone.id, { y: Number(e.target.value) })}
                              className="w-full bg-white px-2 py-1 border border-gray-300 rounded text-xs"
                            />
                          </div>
                          <div>
                            <span className="text-gray-500 text-[10px] block">Width</span>
                            <input
                              type="number"
                              step="0.1"
                              value={Number(selectedZone.width.toFixed(2))}
                              onChange={(e) => handleUpdateZone(selectedZone.id, { width: Number(e.target.value) })}
                              className="w-full bg-white px-2 py-1 border border-gray-300 rounded text-xs"
                            />
                          </div>
                          <div>
                            <span className="text-gray-500 text-[10px] block">Height</span>
                            <input
                              type="number"
                              step="0.1"
                              value={Number(selectedZone.height.toFixed(2))}
                              onChange={(e) => handleUpdateZone(selectedZone.id, { height: Number(e.target.value) })}
                              className="w-full bg-white px-2 py-1 border border-gray-300 rounded text-xs"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => handleRemoveZone(selectedZone.id)}
                          className="w-full py-1.5 px-3 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-xs font-bold transition-colors"
                        >
                          Delete This Zone
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* List of All Zones */}
            <div className="space-y-2 pt-2">
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
                All Configured Zones ({formData.zones.length})
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {formData.zones.map((zone, idx) => (
                  <div
                    key={zone.id}
                    onClick={() => setSelectedZoneId(zone.id)}
                    className={`flex items-center justify-between p-2.5 rounded-xl border text-sm transition-all cursor-pointer ${
                      selectedZoneId === zone.id
                        ? 'border-indigo-500 bg-indigo-50/50 shadow-sm'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={(e) => handleToggleZoneCorrect(zone.id, e)}
                        className={`p-1 rounded transition-colors ${
                          zone.isCorrect
                            ? 'text-emerald-600 hover:text-emerald-700'
                            : 'text-gray-300 hover:text-gray-500'
                        }`}
                        title={zone.isCorrect ? 'Correct Answer (click to unset)' : 'Distractor (click to set correct)'}
                      >
                        {zone.isCorrect ? (
                          <CheckSquare className="w-5 h-5" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                      <div className="truncate">
                        <span className="font-semibold text-gray-800 block truncate">
                          {zone.label || `Zone #${idx + 1}`}
                        </span>
                        <span className="text-[11px] text-gray-400 block">
                          x: {zone.x.toFixed(1)}%, y: {zone.y.toFixed(1)}% | {zone.width.toFixed(1)}×{zone.height.toFixed(1)}%
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 ml-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          zone.isCorrect
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {zone.isCorrect ? 'Correct' : 'Distractor'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleRemoveZone(zone.id, e)}
                        className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Remove Zone"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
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
