'use client';

import React from 'react';
import { Trash2 } from 'lucide-react';
import { AnswerEditorData } from '@/lib/types';

interface MatrixChoiceEditorProps {
  data: AnswerEditorData;
  onChange: (updates: Partial<AnswerEditorData>) => void;
}

export function MatrixChoiceEditor({ data, onChange }: MatrixChoiceEditorProps) {
  const handleStatementChange = (index: number, text: string) => {
    const newStatements = [...data.statements];
    newStatements[index] = text;
    onChange({ statements: newStatements });
  };

  const handleStatementTruthToggle = (index: number, isOpt1: boolean) => {
    const opt1 = data.options?.[0] || (data.question_type === 'matrix_choice' ? 'Đúng' : 'True');
    const opt2 = data.options?.[1] || (data.question_type === 'matrix_choice' ? 'Sai' : 'False');
    const newAnswers = [...data.correct_answer];
    while (newAnswers.length < data.statements.length) {
      newAnswers.push(opt1);
    }
    newAnswers[index] = isOpt1 ? opt1 : opt2;
    onChange({ correct_answer: newAnswers });
  };

  const handleAddStatement = () => {
    const opt1 = data.options?.[0] || (data.question_type === 'matrix_choice' ? 'Đúng' : 'True');
    const newStatements = [...data.statements, `Statement ${data.statements.length + 1}`];
    const newAnswers = [...data.correct_answer];
    while (newAnswers.length < data.statements.length) {
      newAnswers.push(opt1);
    }
    newAnswers.push(opt1);
    onChange({ statements: newStatements, correct_answer: newAnswers });
  };

  const handleRemoveStatement = (index: number) => {
    const newStatements = data.statements.filter((_, i) => i !== index);
    const newAnswers = data.correct_answer.filter((_, i) => i !== index);
    onChange({ statements: newStatements, correct_answer: newAnswers });
  };

  return (
    <div className="space-y-4">
      {/* Custom Matrix Choice Column Labels */}
      {data.question_type === 'matrix_choice' && (
        <div className="p-3 bg-primary/5 rounded-xl border border-primary/20 flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold text-primary">Column Options:</span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={data.options?.[0] || 'Đúng'}
              onChange={(e) => {
                const newOpts = [e.target.value, data.options?.[1] || 'Sai'];
                onChange({ options: newOpts });
              }}
              placeholder="Option 1 (e.g. Đúng)"
              className="bg-card px-2.5 py-1 border border-border rounded-lg text-xs font-bold text-primary focus:ring-2 focus:ring-primary outline-none w-28 transition-all duration-200"
            />
            <span className="text-muted-foreground text-xs font-bold">/</span>
            <input
              type="text"
              value={data.options?.[1] || 'Sai'}
              onChange={(e) => {
                const newOpts = [data.options?.[0] || 'Đúng', e.target.value];
                onChange({ options: newOpts });
              }}
              placeholder="Option 2 (e.g. Sai)"
              className="bg-card px-2.5 py-1 border border-border rounded-lg text-xs font-bold text-destructive focus:ring-2 focus:ring-primary outline-none w-28 transition-all duration-200"
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-bold text-foreground">Statements & Answers</span>
        <button 
          type="button"
          onClick={handleAddStatement}
          className="text-sm font-bold text-primary hover:text-primary/90 transition-all duration-200"
        >
          + Add Statement
        </button>
      </div>

      {data.statements.length === 0 && (
        <p className="text-sm text-muted-foreground italic">No statements added yet. Click &quot;+ Add Statement&quot; to add one.</p>
      )}

      {data.statements.map((stmt, i) => {
        const opt1 = data.options?.[0] || (data.question_type === 'matrix_choice' ? 'Đúng' : 'True');
        const opt2 = data.options?.[1] || (data.question_type === 'matrix_choice' ? 'Sai' : 'False');
        const currentAnswer = data.correct_answer[i] || opt1;
        const isOpt1Selected = currentAnswer === opt1 || 
          (opt1.toLowerCase() === 'true' && currentAnswer.toLowerCase() === 'true') ||
          (opt1 === 'Đúng' && (currentAnswer === 'Đúng' || currentAnswer.toLowerCase() === 'true'));

        return (
          <div key={i} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-card p-2 sm:p-3 rounded-2xl border border-border shadow-sm hover:shadow-md hover:border-primary/30 transition-all duration-200">
            <span className="font-bold text-xs text-muted-foreground w-6 shrink-0">{i + 1}.</span>
            <input
              type="text"
              value={stmt}
              onChange={(e) => handleStatementChange(i, e.target.value)}
              className="flex-1 bg-muted/50 focus:bg-background text-foreground px-3 py-2.5 border border-transparent focus:border-primary rounded-xl outline-none transition-all duration-200 text-sm font-medium"
              placeholder={`Statement ${i + 1}`}
            />
            <div className="flex items-center gap-1.5 shrink-0 justify-end">
              <button
                type="button"
                onClick={() => handleStatementTruthToggle(i, true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all duration-200 ${
                  isOpt1Selected 
                    ? 'bg-success text-success-foreground shadow-sm' 
                    : 'bg-card text-muted-foreground border border-border hover:bg-muted'
                }`}
              >
                {opt1.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={() => handleStatementTruthToggle(i, false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all duration-200 ${
                  !isOpt1Selected 
                    ? 'bg-destructive text-destructive-foreground shadow-sm' 
                    : 'bg-card text-muted-foreground border border-border hover:bg-muted'
                }`}
              >
                {opt2.toUpperCase()}
              </button>
              <button 
                type="button"
                onClick={() => handleRemoveStatement(i)}
                className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition-all duration-200 ml-1"
                title="Remove statement"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
