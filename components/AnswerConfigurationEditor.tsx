'use client';

import React from 'react';
import { HotspotZone, AnswerEditorData } from '@/lib/types';
import { normalizeQuestionType, type QuestionTypeId } from '@/lib/question-types';
import { ChoiceEditor } from './editor/ChoiceEditor';
import { MatrixChoiceEditor } from './editor/MatrixChoiceEditor';
import { MatchingEditor } from './editor/MatchingEditor';
import { OrderingEditor } from './editor/OrderingEditor';
import { HotspotCanvasEditor } from './editor/HotspotCanvasEditor';
import { SvgColoringEditor } from './editor/SvgColoringEditor';
import { DragDropClassificationEditor } from './editor/DragDropClassificationEditor';

export type { AnswerEditorData };

interface AnswerConfigurationEditorProps {
  data: AnswerEditorData;
  onChange: (updates: Partial<AnswerEditorData>) => void;
}

const EDITOR_MAP: Partial<Record<QuestionTypeId, React.ComponentType<{ data: AnswerEditorData; onChange: (updates: Partial<AnswerEditorData>) => void }>>> = {
  single_choice: ChoiceEditor,
  multiple_choice: ChoiceEditor,
  multiple_true_false: MatrixChoiceEditor,
  matrix_choice: MatrixChoiceEditor,
  matching: MatchingEditor,
  ordering: OrderingEditor,
  hotspot: HotspotCanvasEditor,
  svg_coloring: SvgColoringEditor,
  drag_drop_classification: DragDropClassificationEditor,
};

export function AnswerConfigurationEditor({ data, onChange }: AnswerConfigurationEditorProps) {
  const normType = normalizeQuestionType(data.question_type);
  const EditorComponent = EDITOR_MAP[normType];

  if (EditorComponent) {
    return <EditorComponent data={data} onChange={onChange} />;
  }

  return (
    <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-500">
      No editor available for question type &quot;{data.question_type}&quot;.
    </div>
  );
}

export { validateAndFormatQuestion } from '@/lib/validation/question';
