'use client';

import React from 'react';
import { Question } from '@/lib/types';
import { normalizeQuestionType, type QuestionTypeId } from '@/lib/question-types';
import { SingleChoiceInput } from './renderers/SingleChoiceInput';
import { MultipleChoiceInput } from './renderers/MultipleChoiceInput';
import { MultipleTrueFalseInput } from './renderers/MultipleTrueFalseInput';
import { MatchingInput } from './renderers/MatchingInput';
import { OrderingInput } from './renderers/OrderingInput';
import { HotspotInput } from './renderers/HotspotInput';
import { SvgColoringInput } from './renderers/SvgColoringInput';
import { DragDropClassificationInput } from './renderers/DragDropClassificationInput';

export interface QuestionEvaluation {
  correct: boolean;
  correctAnswer: unknown;
  explanation?: string;
}

interface AnswerInputProps {
  question: Question;
  value: unknown;
  onChange: (val: unknown) => void;
  evaluation?: QuestionEvaluation | null;
  disabled?: boolean;
}

const RENDERER_MAP: Partial<Record<QuestionTypeId, React.ComponentType<any>>> = {
  single_choice: SingleChoiceInput,
  multiple_choice: MultipleChoiceInput,
  multiple_true_false: MultipleTrueFalseInput,
  matrix_choice: MultipleTrueFalseInput,
  matching: MatchingInput,
  ordering: OrderingInput,
  hotspot: HotspotInput,
  svg_coloring: SvgColoringInput,
  drag_drop_classification: DragDropClassificationInput,
};

export function AnswerInput({ question, value, onChange, evaluation, disabled }: AnswerInputProps) {
  const rawType = question.question_type || (question as any).type;
  const normalizedType = normalizeQuestionType(rawType);
  const RendererComponent = RENDERER_MAP[normalizedType];

  if (RendererComponent) {
    return (
      <RendererComponent
        question={question as any}
        value={value}
        onChange={onChange}
        evaluation={evaluation}
        disabled={disabled}
      />
    );
  }

  const fallbackType = rawType || 'unsupported';
  return (
    <div className="p-6 bg-[#F9FAFB] rounded-2xl border-2 border-dashed border-[#A5B4FC] flex flex-col items-center justify-center text-center">
      <span className="block mb-2 font-bold text-[#6366F1] uppercase tracking-wider text-xs">
        Placeholder UI for {fallbackType}
      </span>
      <p className="text-sm text-[#475569] font-medium mb-6">
        Component renderer for <code className="bg-[#E0E7FF] text-[#4F46E5] px-1 py-0.5 rounded">{fallbackType}</code> goes here.
      </p>
    </div>
  );
}
