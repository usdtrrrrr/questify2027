'use client';

import React from 'react';
import { Trash2 } from 'lucide-react';
import { AnswerEditorData, QuestionOption } from '@/lib/types';

interface MatrixChoiceEditorProps {
  data: AnswerEditorData;
  onChange: (updates: Partial<AnswerEditorData>) => void;
}

export function MatrixChoiceEditor({ data, onChange }: MatrixChoiceEditorProps) {
  const rawOpt1 = data.options?.[0];
  const opt1 = (typeof rawOpt1 === 'object' && rawOpt1 !== null ? rawOpt1.text : rawOpt1) || (data.question_type === 'matrix_choice' ? 'Đúng' : 'True');
  const rawOpt2 = data.options?.[1];
  const opt2 = (typeof rawOpt2 === 'object' && rawOpt2 !== null ? rawOpt2.text : rawOpt2) || (data.question_type === 'matrix_choice' ? 'Sai' : 'False');

  const handleStatementChange = (index: number, text: string) => {
    const newStatements = [...data.statements];
    newStatements[index] = text;
    onChange({ statements: newStatements });
  };

  const handleStatementTruthToggle = (index: number, isOpt1: boolean) => {
    const newAnswers = [...data.correct_answer];
    while (newAnswers.length < data.statements.length) {
      newAnswers.push(opt1);
    }
    newAnswers[index] = isOpt1 ? opt1 : opt2;
    onChange({ correct_answer: newAnswers });
  };

  const handleAddStatement = () => {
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
              value={opt1}
              onChange={(e) => {
                const newOpts: QuestionOption[] = [
                  { text: e.target.value, pinned: false },
                  { text: opt2, pinned: false }
                ];
                onChange({ options: newOpts });
              }}
              placeholder="Option 1 (e.g. Đúng)"
              className="bg-white px-2.5 py-1 border border-slate-200/90 rounded-lg text-xs font-bold text-primary focus:ring-2 focus:ring-primary outline-none w-28 transition-all duration-200"
            />
            <span className="text-slate-500 text-xs font-bold">/</span>
            <input
              type="text"
              value={opt2}
              onChange={(e) => {
                const newOpts: QuestionOption[] = [
                  { text: opt1, pinned: false },
                  { text: e.target.value, pinned: false }
                ];
                onChange({ options: newOpts });
              }}
              placeholder="Option 2 (e.g. Sai)"
              className="bg-white px-2.5 py-1 border border-slate-200/90 rounded-lg text-xs font-bold text-danger focus:ring-2 focus:ring-primary outline-none w-28 transition-all duration-200"
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-bold text-ink">Statements & Answers</span>
        <button 
          type="button"
          onClick={handleAddStatement}
          className="text-sm font-bold text-primary hover:text-primary/90 transition-all duration-200 cursor-pointer"
        >
          + Add Statement
        </button>
      </div>

      {data.statements.length === 0 && (
        <p className="text-sm text-slate-500 italic">No statements added yet. Click &quot;+ Add Statement&quot; to add one.</p>
      )}

      {data.statements.map((stmt, i) => {
        const currentAnswer = data.correct_answer[i] || opt1;
        const isOpt1Selected = currentAnswer === opt1 || 
          (opt1.toLowerCase() === 'true' && currentAnswer.toLowerCase() === 'true') ||
          (opt1 === 'Đúng' && (currentAnswer === 'Đúng' || currentAnswer.toLowerCase() === 'true'));

        return (
          <div key={i} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-white p-2 sm:p-3 rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-primary/30 transition-all duration-200">
            <span className="font-bold text-xs text-slate-500 w-6 shrink-0">{i + 1}.</span>
            <input
              type="text"
              value={stmt}
              onChange={(e) => handleStatementChange(i, e.target.value)}
              className="flex-1 bg-slate-50/50 focus:bg-white text-ink px-3 py-2.5 border border-transparent focus:border-primary rounded-xl outline-none transition-all duration-200 text-sm font-medium"
              placeholder={`Statement ${i + 1}`}
            />
            <div className="flex items-center gap-1.5 shrink-0 justify-end">
              <button
                type="button"
                onClick={() => handleStatementTruthToggle(i, true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all duration-200 cursor-pointer ${
                  isOpt1Selected 
                    ? 'bg-success text-white shadow-sm' 
                    : 'bg-white text-slate-500 border border-slate-200/90 hover:bg-slate-50'
                }`}
              >
                {opt1.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={() => handleStatementTruthToggle(i, false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all duration-200 cursor-pointer ${
                  !isOpt1Selected 
                    ? 'bg-danger text-white shadow-sm' 
                    : 'bg-white text-slate-500 border border-slate-200/90 hover:bg-slate-50'
                }`}
              >
                {opt2.toUpperCase()}
              </button>
              <button 
                type="button"
                onClick={() => handleRemoveStatement(i)}
                className="p-2 text-slate-500 hover:text-danger hover:bg-danger/10 rounded-xl transition-all duration-200 ml-1 cursor-pointer"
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
