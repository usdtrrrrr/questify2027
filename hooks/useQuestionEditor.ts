'use client';

import { useState, useEffect, useCallback } from 'react';
import { HotspotZone, QuestionOption } from '@/lib/types';
import { validateAndFormatQuestion } from '@/components/AnswerConfigurationEditor';
import { adminClientCache } from '@/lib/cache/adminClientCache';

export interface QuestionFormData {
  question_text: string;
  category: string;
  points: number;
  explanation: string;
  image_url: string;
  required: boolean;
  isSharedToBank?: boolean;
  tags?: string[];
  createdBy?: string;
  question_type: string;
  levelId: string;
  testId?: string;
  options: QuestionOption[];
  correct_answer: string[];
  statements: string[];
  matching_pairs: { sideA: string; sideB: string }[];
  zones: HotspotZone[];
  classification_zones: { id: string; label: string }[];
  classification_items: { id: string; text: string; correct_zone: string }[];
}

export function useQuestionEditor(id: string) {
  const cacheKey = id ? `admin:question:${id}` : '';
  const cachedInitial = cacheKey ? adminClientCache.getData<QuestionFormData>(cacheKey) : null;

  const [loading, setLoading] = useState<boolean>(() => !cachedInitial && (!cacheKey || !adminClientCache.has(cacheKey)));
  const [isRevalidating, setIsRevalidating] = useState<boolean>(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [alertModal, setAlertModal] = useState<{
    isOpen: boolean;
    title?: string;
    message: string;
    type?: 'error' | 'warning' | 'info' | 'success';
  } | null>(null);

  const closeAlertModal = () => setAlertModal(null);

  const [formData, setFormData] = useState<QuestionFormData>(() => cachedInitial || ({
    question_text: '',
    category: '',
    points: 1,
    explanation: '',
    image_url: '',
    required: false,
    isSharedToBank: false,
    tags: [],
    createdBy: '',
    question_type: '',
    levelId: '',
    options: [],
    correct_answer: [],
    statements: [],
    matching_pairs: [],
    zones: [],
    classification_zones: [],
    classification_items: []
  }));

  const mapQuestionData = useCallback((question: any): QuestionFormData => {
    const qType = question.question_type || 'Unknown';
    let rawOpts: any[] = question.options || [];
    let opts: QuestionOption[] = rawOpts.map((opt: any) => {
      if (typeof opt === 'string') {
        return { text: opt, pinned: false };
      }
      return {
        id: opt?.id,
        text: String(opt?.text ?? ''),
        pinned: Boolean(opt?.pinned)
      };
    });

    if (['multiple_true_false', 'matrix_choice'].includes(qType)) {
      const defaultOpt1 = qType === 'matrix_choice' ? 'Đúng' : 'True';
      const defaultOpt2 = qType === 'matrix_choice' ? 'Sai' : 'False';
      if (opts.length === 0) {
        opts = [{ text: defaultOpt1, pinned: false }, { text: defaultOpt2, pinned: false }];
      } else if (opts.length === 1) {
        opts = [opts[0], { text: defaultOpt2, pinned: false }];
      } else if (opts.length > 2) {
        opts = opts.slice(0, 2);
      }
    } else if (qType === 'ordering') {
      if (opts.length === 0 && Array.isArray(question.correct_answer) && question.correct_answer.length > 0) {
        opts = question.correct_answer.map((ans: string) => ({ text: ans, pinned: false }));
      }
    }

    let matchingPairs: { sideA: string; sideB: string }[] = [];
    if (qType === 'matching' && Array.isArray(question.correct_answer)) {
      matchingPairs = question.correct_answer.map((ans: string) => {
        const parts = ans.split('|');
        return {
          sideA: parts[0] || '',
          sideB: parts.slice(1).join('|') || ''
        };
      });
    }

    const classificationZones = Array.isArray(question.classification_zones) ? question.classification_zones : [];
    const classificationItems = Array.isArray(question.classification_items) ? question.classification_items : [];

    return {
      question_text: question.question_text || '',
      category: question.category || '',
      points: question.points || 1,
      explanation: question.explanation || '',
      image_url: question.image_url || '',
      required: !!question.required,
      isSharedToBank: !!question.isSharedToBank,
      tags: Array.isArray(question.tags) ? question.tags : [],
      createdBy: question.createdBy || '',
      question_type: qType,
      levelId: question.testId || question.levelId || 'None',
      testId: question.testId || question.levelId || 'None',
      options: opts,
      correct_answer: question.correct_answer || [],
      statements: question.statements || [],
      matching_pairs: matchingPairs,
      zones: Array.isArray(question.zones) ? question.zones : [],
      classification_zones: classificationZones,
      classification_items: classificationItems
    };
  }, []);

  const fetchQuestion = useCallback(async () => {
    if (!id) return;
    const currentKey = `admin:question:${id}`;
    if (!adminClientCache.has(currentKey)) {
      setLoading(true);
    } else {
      setIsRevalidating(true);
    }
    setError('');
    try {
      const res = await fetch(`/api/admin/questions/${id}`);
      const data = await res.json();

      if (res.ok && data.question) {
        const mapped = mapQuestionData(data.question);
        adminClientCache.set(currentKey, mapped);
        setFormData(mapped);
      } else {
        setError(data.error || 'Failed to fetch question');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while fetching the question');
    } finally {
      setLoading(false);
      setIsRevalidating(false);
    }
  }, [id, mapQuestionData]);

  useEffect(() => {
    let ignore = false;
    if (!id) return;

    const currentKey = `admin:question:${id}`;
    const cached = adminClientCache.getData<QuestionFormData>(currentKey);

    Promise.resolve().then(() => {
      if (!ignore && cached) {
        setFormData(cached);
        setLoading(false);
        setIsRevalidating(true);
      }
    });

    fetch(`/api/admin/questions/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (data.question) {
            const mapped = mapQuestionData(data.question);
            adminClientCache.set(currentKey, mapped);
            setFormData(mapped);
          } else {
            setError(data.error || 'Failed to fetch question');
          }
          setLoading(false);
          setIsRevalidating(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error(err);
          setError('An error occurred while fetching the question');
          setLoading(false);
          setIsRevalidating(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [id, mapQuestionData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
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
        if (id) {
          adminClientCache.invalidate(`admin:question:${id}`);
        }
        adminClientCache.invalidatePrefix('admin:questions');
        setAlertModal({
          isOpen: true,
          title: 'Success',
          message: 'Question saved successfully!',
          type: 'success'
        });
        return true;
      } else {
        const data = await res.json().catch(() => ({}));
        const errMsg = data.error || 'Failed to save question';
        setError(errMsg);
        setAlertModal({
          isOpen: true,
          title: 'Error',
          message: errMsg,
          type: 'error'
        });
        return false;
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while saving');
      setAlertModal({
        isOpen: true,
        title: 'Error',
        message: 'An error occurred while saving',
        type: 'error'
      });
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    loading,
    isRevalidating,
    saving,
    error,
    setError,
    formData,
    setFormData,
    handleChange,
    handleSave,
    refresh: fetchQuestion,
    alertModal,
    setAlertModal,
    closeAlertModal
  };
}
