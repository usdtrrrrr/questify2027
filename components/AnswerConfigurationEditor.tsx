'use client';

import React from 'react';
import { HotspotZone, AnswerEditorData } from '@/lib/types';
import { ChoiceEditor } from './editor/ChoiceEditor';
import { MatrixChoiceEditor } from './editor/MatrixChoiceEditor';
import { MatchingEditor } from './editor/MatchingEditor';
import { OrderingEditor } from './editor/OrderingEditor';
import { HotspotCanvasEditor } from './editor/HotspotCanvasEditor';
import { SvgColoringEditor } from './editor/SvgColoringEditor';

export type { AnswerEditorData };

interface AnswerConfigurationEditorProps {
  data: AnswerEditorData;
  onChange: (updates: Partial<AnswerEditorData>) => void;
}

export function AnswerConfigurationEditor({ data, onChange }: AnswerConfigurationEditorProps) {
  switch (data.question_type) {
    case 'single_choice':
    case 'multiple_choice':
      return <ChoiceEditor data={data} onChange={onChange} />;
    case 'multiple_true_false':
    case 'matrix_choice':
      return <MatrixChoiceEditor data={data} onChange={onChange} />;
    case 'matching':
      return <MatchingEditor data={data} onChange={onChange} />;
    case 'ordering':
      return <OrderingEditor data={data} onChange={onChange} />;
    case 'hotspot':
      return <HotspotCanvasEditor data={data} onChange={onChange} />;
    case 'svg_coloring':
    case 'coloring':
    case 'target_identification':
      return <SvgColoringEditor data={data} onChange={onChange} />;
    default:
      return (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-500">
          No editor available for question type &quot;{data.question_type}&quot;.
        </div>
      );
  }
}

export { validateAndFormatQuestion } from '@/lib/validation/question';
