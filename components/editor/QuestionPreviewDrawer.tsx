'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Eye, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Award, 
  Sparkles, 
  RotateCcw, 
  AlertTriangle,
  FileCheck,
  Smartphone,
  Monitor
} from 'lucide-react';
import { AnswerInput } from '@/components/AnswerInput';
import { Question } from '@/lib/types';
import { validateAndFormatQuestion } from '@/lib/validation/question';
import { evaluateGrade } from '@/lib/grading';

interface QuestionPreviewDrawerProps {
  questionData: {
    question_text: string;
    question_type: string;
    category?: string;
    points?: number | string;
    options?: string[];
    correct_answer?: string[] | string;
    statements?: string[];
    matching_pairs?: { sideA: string; sideB: string }[];
    zones?: any[];
    explanation?: string;
    image_url?: string;
  };
  levelId?: string;
  onClose?: () => void;
}

export function QuestionPreviewDrawer({
  questionData,
  levelId = 'preview_test',
  onClose
}: QuestionPreviewDrawerProps) {
  const [viewMode, setViewMode] = useState<'student' | 'answer_key'>('student');
  const [userAnswer, setUserAnswer] = useState<any>(null);
  const [evaluated, setEvaluated] = useState<boolean | null>(null);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [prevType, setPrevType] = useState(questionData.question_type);

  // Reset simulated answer when question type changes during render (React recommended pattern)
  if (prevType !== questionData.question_type) {
    setPrevType(questionData.question_type);
    setUserAnswer(null);
    setEvaluated(null);
  }

  // Construct standard Question object for AnswerInput
  const previewQuestion: Question = useMemo(() => {
    return {
      id: 'preview-question-id',
      text: questionData.question_text || 'Enter your question text...',
      question_text: questionData.question_text || 'Enter your question text...',
      type: questionData.question_type || 'single_choice',
      question_type: questionData.question_type || 'single_choice',
      category: questionData.category || 'General',
      points: Number(questionData.points) || 1,
      options: Array.isArray(questionData.options) ? questionData.options : [],
      correct_answer: Array.isArray(questionData.correct_answer) 
        ? questionData.correct_answer 
        : (questionData.correct_answer ? [questionData.correct_answer] : []),
      statements: Array.isArray(questionData.statements) ? questionData.statements : [],
      matching_pairs: questionData.matching_pairs,
      zones: Array.isArray(questionData.zones) ? questionData.zones : [],
      explanation: questionData.explanation || '',
      image_url: questionData.image_url || '',
      required: false
    };
  }, [questionData]);

  // Real-time validation check
  const validation = useMemo(() => {
    return validateAndFormatQuestion(questionData);
  }, [questionData]);

  const handleTestEvaluation = () => {
    if (userAnswer === null || userAnswer === undefined) return;
    try {
      const singleGrade = evaluateGrade([previewQuestion], { [previewQuestion.id]: userAnswer }, levelId);
      const isCorrect = (singleGrade.results[0]?.pointsAwarded || 0) > 0;
      setEvaluated(isCorrect);
    } catch {
      setEvaluated(false);
    }
  };

  const handleResetAnswer = () => {
    setUserAnswer(null);
    setEvaluated(null);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 border-l border-gray-200 rounded-r-2xl overflow-hidden shadow-sm">
      {/* Header Toolbar */}
      <div className="p-4 bg-white border-b border-gray-200 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
            <Eye className="w-4 h-4" />
          </span>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-[#1E1B4B]">
              Interactive Live Preview
            </h4>
            <p className="text-[11px] text-gray-500 font-medium">
              Real-time student rendering & answer key
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Viewport switch */}
          <div className="flex items-center p-0.5 bg-gray-100 rounded-lg border border-gray-200">
            <button
              type="button"
              onClick={() => setPreviewViewport('desktop')}
              className={`p-1 rounded-md transition-colors ${
                previewViewport === 'desktop' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-gray-400 hover:text-gray-600'
              }`}
              title="Desktop View"
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewViewport('mobile')}
              className={`p-1 rounded-md transition-colors ${
                previewViewport === 'mobile' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-gray-400 hover:text-gray-600'
              }`}
              title="Mobile View"
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Toggle between Student Simulation and Answer Key */}
          <div className="flex items-center p-0.5 bg-gray-100 rounded-lg border border-gray-200">
            <button
              type="button"
              onClick={() => setViewMode('student')}
              className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${
                viewMode === 'student'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Student View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('answer_key')}
              className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${
                viewMode === 'answer_key'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Answer Key
            </button>
          </div>
        </div>
      </div>

      {/* Validation Status Indicator */}
      {validation.error ? (
        <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 flex items-center gap-2 text-xs font-semibold text-amber-800 shrink-0">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Notice: {validation.error}</span>
        </div>
      ) : (
        <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between text-xs font-bold text-emerald-800 shrink-0">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Question syntax valid and ready to publish
          </span>
          <span className="text-[11px] font-mono text-emerald-700">
            {previewQuestion.points} {previewQuestion.points === 1 ? 'pt' : 'pts'}
          </span>
        </div>
      )}

      {/* Main Preview Screen */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
        <div className={`mx-auto transition-all ${previewViewport === 'mobile' ? 'max-w-sm border border-gray-300 rounded-3xl p-4 bg-white shadow-md' : 'w-full'}`}>
          {/* Question Card Header (Identical to Student Quiz Screen) */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 text-xs font-black uppercase tracking-wider rounded-md capitalize">
                  {previewQuestion.question_type.replace(/_/g, ' ')}
                </span>
                <span className="px-2.5 py-0.5 bg-gray-100 text-gray-600 text-xs font-semibold rounded-md">
                  {previewQuestion.category}
                </span>
              </div>
              <span className="flex items-center gap-1 text-xs font-bold text-emerald-600">
                <Award className="w-3.5 h-3.5" />
                {previewQuestion.points} {previewQuestion.points === 1 ? 'point' : 'points'}
              </span>
            </div>

            {/* Question Text */}
            <h3 className="text-base sm:text-lg font-bold text-[#1E1B4B] leading-relaxed whitespace-pre-wrap">
              {previewQuestion.question_text || (
                <span className="text-gray-400 italic">No question prompt provided yet</span>
              )}
            </h3>

            {/* If question has an image */}
            {previewQuestion.image_url && (
              <div className="rounded-xl overflow-hidden border border-gray-200 bg-gray-50 flex items-center justify-center max-h-64">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewQuestion.image_url}
                  alt="Question Diagram"
                  className="max-h-64 object-contain"
                />
              </div>
            )}

            {/* Mode 1: Interactive Student Simulation */}
            {viewMode === 'student' ? (
              <div className="pt-2 space-y-4">
                <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
                  <p className="text-xs text-indigo-900 font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    Try answering below as a student to test interactions:
                  </p>
                </div>

                <AnswerInput
                  question={previewQuestion}
                  value={userAnswer}
                  onChange={setUserAnswer}
                />

                {/* Simulated evaluation trigger */}
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleTestEvaluation}
                    disabled={userAnswer === null || userAnswer === undefined}
                    className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                  >
                    <FileCheck className="w-3.5 h-3.5" />
                    Test Grade My Input
                  </button>

                  {userAnswer !== null && (
                    <button
                      type="button"
                      onClick={handleResetAnswer}
                      className="text-xs font-semibold text-gray-500 hover:text-gray-800 flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset Answer
                    </button>
                  )}
                </div>

                {evaluated !== null && (
                  <div
                    className={`p-4 rounded-xl border flex items-center gap-3 text-xs font-bold transition-all animate-in fade-in ${
                      evaluated
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                        : 'bg-rose-50 text-rose-900 border-rose-300'
                    }`}
                  >
                    {evaluated ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                    <div>
                      <p className="text-sm font-black">
                        {evaluated ? 'Correct! Full points awarded.' : 'Incorrect answer picked.'}
                      </p>
                      <p className="text-xs font-medium opacity-90 mt-0.5">
                        {evaluated 
                          ? 'Grading engine confirmed this response matches your answer criteria.' 
                          : 'Check the Answer Key tab to verify expected answers.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Mode 2: Answer Key & Grading Rubric View */
              <div className="pt-2 space-y-4">
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                  <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Correct Answer Configuration
                  </h4>
                  <div className="space-y-2 mt-2 text-xs">
                    {previewQuestion.question_type === 'single_choice' || previewQuestion.question_type === 'multiple_choice' ? (
                      <div className="space-y-1.5">
                        {previewQuestion.options?.map((opt, i) => {
                          const isCorrect = Array.isArray(previewQuestion.correct_answer)
                            ? previewQuestion.correct_answer.includes(opt)
                            : previewQuestion.correct_answer === opt;
                          return (
                            <div
                              key={i}
                              className={`p-2.5 rounded-lg border flex items-center justify-between ${
                                isCorrect
                                  ? 'bg-emerald-100/70 border-emerald-300 text-emerald-950 font-bold'
                                  : 'bg-gray-50 border-gray-200 text-gray-500'
                              }`}
                            >
                              <span>{opt}</span>
                              {isCorrect && (
                                <span className="text-[10px] uppercase font-black tracking-wider px-2 py-0.5 bg-emerald-600 text-white rounded">
                                  Correct
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : previewQuestion.question_type === 'multiple_true_false' || previewQuestion.question_type === 'matrix_choice' ? (
                      <div className="space-y-1.5">
                        {previewQuestion.statements?.map((stmt, i) => {
                          const correctVal = Array.isArray(previewQuestion.correct_answer)
                            ? previewQuestion.correct_answer[i]
                            : 'True';
                          return (
                            <div
                              key={i}
                              className="p-2.5 bg-white rounded-lg border border-gray-200 flex items-center justify-between"
                            >
                              <span className="font-medium text-gray-800">{stmt}</span>
                              <span className={`px-2 py-0.5 rounded text-[11px] font-black uppercase ${
                                correctVal === 'True' || correctVal === 'Đúng'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : 'bg-rose-100 text-rose-800 border border-rose-300'
                              }`}>
                                {correctVal}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ) : previewQuestion.question_type === 'matching' ? (
                      <div className="space-y-1.5">
                        {(previewQuestion.correct_answer as string[])?.map((pairStr, i) => {
                          const [sideA, sideB] = String(pairStr).split('|');
                          return (
                            <div
                              key={i}
                              className="p-2.5 bg-white rounded-lg border border-gray-200 flex items-center justify-between"
                            >
                              <span className="font-bold text-indigo-900">{sideA}</span>
                              <span className="text-gray-400">➔</span>
                              <span className="font-semibold text-emerald-700">{sideB}</span>
                            </div>
                          );
                        })}
                      </div>
                    ) : previewQuestion.question_type === 'ordering' ? (
                      <ol className="list-decimal list-inside space-y-1 bg-white p-3 rounded-lg border border-gray-200">
                        {(previewQuestion.correct_answer as string[])?.map((item, i) => (
                          <li key={i} className="font-bold text-gray-800 py-1">
                            {item}
                          </li>
                        ))}
                      </ol>
                    ) : previewQuestion.question_type === 'hotspot' ? (
                      <div className="space-y-1">
                        <p className="text-xs text-indigo-900 font-semibold">
                          Target Hotspots ({previewQuestion.zones?.length || 0} zones):
                        </p>
                        {previewQuestion.zones?.map((z, i) => (
                          <div
                            key={i}
                            className={`p-2 rounded-lg border flex items-center justify-between ${
                              z.isCorrect
                                ? 'bg-emerald-100/60 border-emerald-300 text-emerald-900 font-bold'
                                : 'bg-gray-100 border-gray-200 text-gray-600'
                            }`}
                          >
                            <span>{z.label || `Zone ${i + 1}`} ({z.x}%, {z.y}%)</span>
                            <span>{z.isCorrect ? '✓ Correct Target' : 'Distractor'}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-600">Coloring target zones configured.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Explanation Preview */}
            {previewQuestion.explanation && (
              <div className="p-4 bg-amber-50/70 border border-amber-200/80 rounded-xl space-y-1 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-amber-900">
                  <HelpCircle className="w-4 h-4 text-amber-600" />
                  <span>Student Feedback & Explanation</span>
                </div>
                <p className="text-gray-700 leading-relaxed pl-5">
                  {previewQuestion.explanation}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
