'use client';

import React, { useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { QuestionOption } from '@/lib/types';

export interface GenerateExplanationButtonProps {
  questionData: {
    question_text: string;
    question_type?: string;
    options?: (string | QuestionOption)[];
    correct_answer?: string[];
    statements?: string[];
    matching_pairs?: { sideA: string; sideB: string }[];
    zones?: any[];
    classification_items?: any[];
  };
  onGenerated: (explanation: string) => void;
  onError?: (errorMessage: string) => void;
  className?: string;
  disabled?: boolean;
}

export function GenerateExplanationButton({
  questionData,
  onGenerated,
  onError,
  className = '',
  disabled = false
}: GenerateExplanationButtonProps) {
  const { t, locale } = useLanguage();
  const [generating, setGenerating] = useState(false);

  const handleGenerate = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!questionData.question_text || !questionData.question_text.trim()) {
      const err = t(
        'educator.enterQuestionFirstAlert',
        undefined,
        'Please enter the question text first before generating an explanation.'
      );
      if (onError) onError(err);
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch('/api/ai/generate-explanation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...questionData,
          locale
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate explanation');
      }

      if (data.explanation) {
        onGenerated(data.explanation);
      }
    } catch (err: any) {
      console.error('AI explanation generation failed:', err);
      const msg = err.message || t('educator.generateExplanationFailed', undefined, 'Failed to generate explanation');
      if (onError) onError(msg);
    } finally {
      setGenerating(false);
    }
  };

  const isBtnDisabled = disabled || generating;

  return (
    <button
      type="button"
      onClick={handleGenerate}
      disabled={isBtnDisabled}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg transition-all border shadow-2xs ${
        isBtnDisabled
          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
          : 'bg-indigo-50/80 hover:bg-indigo-100/90 text-indigo-700 hover:text-indigo-900 border-indigo-200/80 cursor-pointer active:scale-98'
      } ${className}`}
      title={t('educator.generateExplanationTooltip', undefined, 'Generate explanation using Gemini AI based on question and correct answer')}
    >
      {generating ? (
        <>
          <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
          <span>{t('educator.generatingExplanation', undefined, 'Generating...')}</span>
        </>
      ) : (
        <>
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          <span>{t('educator.generateWithAi', undefined, 'Generate with AI')}</span>
        </>
      )}
    </button>
  );
}
