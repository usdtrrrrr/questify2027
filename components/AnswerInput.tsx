'use client';

import { Question } from '@/lib/types';
import { SingleChoiceInput } from './renderers/SingleChoiceInput';
import { MultipleChoiceInput } from './renderers/MultipleChoiceInput';
import { MultipleTrueFalseInput } from './renderers/MultipleTrueFalseInput';
import { MatchingInput } from './renderers/MatchingInput';
import { OrderingInput } from './renderers/OrderingInput';
import { HotspotInput } from './renderers/HotspotInput';
import { SvgColoringInput } from './renderers/SvgColoringInput';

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

export function AnswerInput({ question, value, onChange, evaluation, disabled }: AnswerInputProps) {
  switch (question.question_type) {
    case 'single_choice':
      return (
        <SingleChoiceInput 
          question={question} 
          value={value} 
          onChange={onChange} 
          evaluation={evaluation}
          disabled={disabled}
        />
      );
    case 'multiple_choice':
      return (
        <MultipleChoiceInput 
          question={question} 
          value={value} 
          onChange={onChange} 
          evaluation={evaluation}
          disabled={disabled}
        />
      );
    case 'multiple_true_false':
    case 'matrix_choice':
      return (
        <MultipleTrueFalseInput 
          question={question as any} 
          value={value} 
          onChange={onChange} 
          evaluation={evaluation}
          disabled={disabled}
        />
      );
    case 'matching':
      return (
        <MatchingInput 
          question={question} 
          value={value} 
          onChange={onChange} 
          evaluation={evaluation}
          disabled={disabled}
        />
      );
    case 'ordering':
      return (
        <OrderingInput 
          question={question as any} 
          value={value} 
          onChange={onChange} 
          evaluation={evaluation}
          disabled={disabled}
        />
      );
    case 'hotspot':
      return <HotspotInput question={question as any} value={value} onChange={onChange} />;
    case 'svg_coloring':
    case 'coloring':
    case 'target_identification':
      return (
        <SvgColoringInput
          question={question as any}
          value={value}
          onChange={onChange}
          evaluation={evaluation}
          disabled={disabled}
        />
      );
    default: {
      const fallbackType = (question as any)?.question_type || 'unsupported';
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
  }
}

