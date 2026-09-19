'use client';

import { useState, useEffect, useCallback } from 'react';
import { HotspotZone } from '@/lib/types';
import { validateAndFormatQuestion } from '@/components/AnswerConfigurationEditor';

export interface QuestionFormData {
  question_text: string;
  category: string;
  points: number;
  explanation: string;
  image_url: string;
  required: boolean;
  question_type: string;
  levelId: string;
  testId?: string;
  options: string[];
  correct_answer: string[];
  statements: string[];
  matching_pairs: { sideA: string; sideB: string }[];
  zones: HotspotZone[];
  classification_zones: { id: string; label: string }[];
  classification_items: { id: string; text: string; correct_zone: string }[];
}

export function useQuestionEditor(id: string) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState<QuestionFormData>({
    question_text: '',
    category: '',
    points: 1,
    explanation: '',
    image_url: '',
    required: false,
    question_type: '',
    levelId: '',
    options: [],
    correct_answer: [],
    statements: [],
    matching_pairs: [],
    zones: [],
    classification_zones: [],
    classification_items: []
  });

  const fetchQuestion = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/questions/${id}`);
      const data = await res.json();

      if (res.ok && data.question) {
        const qType = data.question.question_type || 'Unknown';
        let opts = data.question.options || [];
        if (['multiple_true_false', 'matrix_choice'].includes(qType)) {
          const defaultOpt1 = qType === 'matrix_choice' ? 'Đúng' : 'True';
          const defaultOpt2 = qType === 'matrix_choice' ? 'Sai' : 'False';
          if (opts.length === 0) opts = [defaultOpt1, defaultOpt2];
          else if (opts.length === 1) opts = [opts[0], defaultOpt2];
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

        const classificationZones = Array.isArray(data.question.classification_zones) ? data.question.classification_zones : [];
        const classificationItems = Array.isArray(data.question.classification_items) ? data.question.classification_items : [];

        setFormData({
          question_text: data.question.question_text || '',
          category: data.question.category || '',
          points: data.question.points || 1,
          explanation: data.question.explanation || '',
          image_url: data.question.image_url || '',
          required: !!data.question.required,
          question_type: qType,
          levelId: data.question.testId || data.question.levelId || 'None',
          testId: data.question.testId || data.question.levelId || 'None',
          options: opts,
          correct_answer: data.question.correct_answer || [],
          statements: data.question.statements || [],
          matching_pairs: matchingPairs,
          zones: Array.isArray(data.question.zones) ? data.question.zones : [],
          classification_zones: classificationZones,
          classification_items: classificationItems
        });
      } else {
        setError(data.error || 'Failed to fetch question');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while fetching the question');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let ignore = false;
    if (!id) return;

    fetch(`/api/admin/questions/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (data.question) {
            const qType = data.question.question_type || 'Unknown';
            let opts = data.question.options || [];
            if (['multiple_true_false', 'matrix_choice'].includes(qType)) {
              const defaultOpt1 = qType === 'matrix_choice' ? 'Đúng' : 'True';
              const defaultOpt2 = qType === 'matrix_choice' ? 'Sai' : 'False';
              if (opts.length === 0) opts = [defaultOpt1, defaultOpt2];
              else if (opts.length === 1) opts = [opts[0], defaultOpt2];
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

            const classificationZones = Array.isArray(data.question.classification_zones) ? data.question.classification_zones : [];
            const classificationItems = Array.isArray(data.question.classification_items) ? data.question.classification_items : [];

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
              zones: Array.isArray(data.question.zones) ? data.question.zones : [],
              classification_zones: classificationZones,
              classification_items: classificationItems
            });
          } else {
            setError(data.error || 'Failed to fetch question');
          }
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error(err);
          setError('An error occurred while fetching the question');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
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
        return false;
      }

      const res = await fetch(`/api/admin/questions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validation.payload)
      });

      if (res.ok) {
        alert('Question saved successfully!');
        return true;
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to save question');
        return false;
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while saving');
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    loading,
    saving,
    error,
    setError,
    formData,
    setFormData,
    handleChange,
    handleSave,
    refresh: fetchQuestion
  };
}
