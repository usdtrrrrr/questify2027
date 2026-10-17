// components/results/QuestionReviewSection.tsx — Detailed question review accordion defaulted to Incorrect filter with Next Incorrect jump button
'use client';

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Check,
  X,
  Minus,
  Lightbulb,
  SkipForward
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { AnswerDisplay } from './AnswerDisplay';

export function isAnswerEmpty(answerData: unknown): boolean {
  if (answerData === undefined || answerData === null) return true;
  if (typeof answerData === 'string') return answerData.trim() === '';
  if (Array.isArray(answerData)) {
    if (answerData.length === 0) return true;
    return answerData.every(
      (item) => item === null || item === undefined || (typeof item === 'string' && item.trim() === '')
    );
  }
  if (typeof answerData === 'object') {
    const keys = Object.keys(answerData as object);
    if (keys.length === 0) return true;
    const obj = answerData as Record<string, unknown>;
    const allValuesEmpty = Object.values(obj).every(
      (val) => val === null || val === undefined || (typeof val === 'string' && val.trim() === '')
    );
    if (allValuesEmpty) return true;
    if ('coloredPathIds' in obj) {
      const paths = obj.coloredPathIds;
      if (Array.isArray(paths) && paths.length === 0) return true;
    }
    if ('pathColors' in obj) {
      const pathColors = obj.pathColors as Record<string, unknown>;
      if (!pathColors || Object.keys(pathColors).length === 0) return true;
    }
  }
  return false;
}

interface QuestionReviewSectionProps {
  questionResults?: any[];
}

export function QuestionReviewSection({
  questionResults
}: QuestionReviewSectionProps): React.ReactElement | null {
  const { t } = useLanguage();
  // Collapsed by default, filter defaulted to 'incorrect' ("Sai")
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});
  const [isAllExpanded, setIsAllExpanded] = useState<boolean>(false);
  const [filter, setFilter] = useState<'all' | 'incorrect' | 'skipped' | 'correct'>('incorrect');
  const [wrongPointer, setWrongPointer] = useState<number>(0);

  if (!questionResults || questionResults.length === 0) return null;

  const totalCount = questionResults.length;
  const correctCount = questionResults.filter((q) => q.correct).length;
  const skippedCount = questionResults.filter((q) => !q.correct && isAnswerEmpty(q.submittedAnswer)).length;
  const incorrectCount = questionResults.filter((q) => !q.correct && !isAnswerEmpty(q.submittedAnswer)).length;

  const wrongQuestionsWithIdx = questionResults
    .map((q, idx) => ({ q, displayIndex: idx + 1, qId: q.id || String(idx + 1) }))
    .filter(({ q }) => !q.correct && !isAnswerEmpty(q.submittedAnswer));

  const filteredQuestions = questionResults.filter((q) => {
    if (filter === 'correct') return q.correct;
    if (filter === 'skipped') return !q.correct && isAnswerEmpty(q.submittedAnswer);
    if (filter === 'incorrect') return !q.correct && !isAnswerEmpty(q.submittedAnswer);
    return true;
  });

  const toggleQuestion = (id: string) => {
    setExpandedQuestions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAll = () => {
    const newState = !isAllExpanded;
    setIsAllExpanded(newState);

    const newExpandedState: Record<string, boolean> = {};
    questionResults.forEach((q, idx) => {
      newExpandedState[q.id || String(idx + 1)] = newState;
    });
    setExpandedQuestions(newExpandedState);
  };

  const handleJumpToNextIncorrect = () => {
    if (wrongQuestionsWithIdx.length === 0) return;

    if (filter !== 'incorrect' && filter !== 'all') {
      setFilter('incorrect');
    }

    const targetEntry = wrongQuestionsWithIdx[wrongPointer % wrongQuestionsWithIdx.length];
    setWrongPointer((prev) => (prev + 1) % wrongQuestionsWithIdx.length);

    setExpandedQuestions((prev) => ({
      ...prev,
      [targetEntry.qId]: true
    }));

    setTimeout(() => {
      const el = document.getElementById(`question-result-card-${targetEntry.displayIndex}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  return (
    <div className="flex flex-col gap-5" id="question-review-section">
      {/* Review Section Header & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h3 className="text-xl font-black text-slate-900 tracking-tight" id="question-review-heading">
            {t('results.detailedReview')}
          </h3>
          <p className="text-xs font-semibold text-slate-500">{t('results.reviewSubtitle')}</p>
        </div>

        {/* Action Controls: Filter Chips + Next Incorrect + Expand/Collapse */}
        <div className="flex flex-wrap items-center gap-2" id="review-controls">
          <div className="inline-flex flex-wrap p-1 bg-slate-100 rounded-xl text-xs font-bold" id="review-filter-chips">
            <button
              type="button"
              id="filter-all-questions-btn"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                filter === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('results.filterAll')} ({totalCount})
            </button>
            <button
              type="button"
              id="filter-incorrect-questions-btn"
              onClick={() => setFilter('incorrect')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                filter === 'incorrect'
                  ? 'bg-white text-rose-600 shadow-2xs font-black'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('results.filterIncorrect')} ({incorrectCount})
            </button>
            <button
              type="button"
              id="filter-skipped-questions-btn"
              onClick={() => setFilter('skipped')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                filter === 'skipped'
                  ? 'bg-white text-slate-700 shadow-2xs font-black'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('results.filterSkipped')} ({skippedCount})
            </button>
            <button
              type="button"
              id="filter-correct-questions-btn"
              onClick={() => setFilter('correct')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                filter === 'correct'
                  ? 'bg-white text-emerald-600 shadow-2xs font-black'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('results.filterCorrect')} ({correctCount})
            </button>
          </div>

          {incorrectCount > 0 && (
            <button
              type="button"
              id="next-incorrect-question-btn"
              onClick={handleJumpToNextIncorrect}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-colors shadow-2xs cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5 text-rose-600" />
              <span>{t('results.nextIncorrectBtn')}</span>
            </button>
          )}

          <button
            type="button"
            id="toggle-all-questions-btn"
            onClick={toggleAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200/80 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
          >
            {isAllExpanded ? (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-slate-500" />
                <span>{t('results.collapseAll')}</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-slate-500" />
                <span>{t('results.expandAll')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Questions Accordion List */}
      <div className="flex flex-col gap-3" id="questions-list">
        {filteredQuestions.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200/80 text-sm font-semibold text-slate-400">
            {t('results.noQuestionsMatchFilter')}
          </div>
        ) : (
          filteredQuestions.map((q, filteredIdx) => {
            const isCorrect = q.correct;
            const isSkipped = !isCorrect && isAnswerEmpty(q.submittedAnswer);
            const originalIndex = questionResults.findIndex(
              (item) => (item.id || item.questionText) === (q.id || q.questionText)
            );
            const displayIndex = originalIndex >= 0 ? originalIndex + 1 : filteredIdx + 1;
            const qId = q.id || String(displayIndex);
            const isExpanded = Boolean(expandedQuestions[qId]);

            return (
              <div
                key={qId}
                id={`question-result-card-${displayIndex}`}
                className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden shadow-2xs ${
                  isCorrect
                    ? 'border-slate-200/90 hover:border-emerald-300'
                    : isSkipped
                    ? 'border-slate-200/90 hover:border-slate-400'
                    : 'border-slate-200/90 hover:border-rose-300'
                }`}
              >
                <button
                  type="button"
                  id={`toggle-question-btn-${displayIndex}`}
                  onClick={() => toggleQuestion(qId)}
                  className="w-full text-left p-5 sm:p-6 flex flex-col gap-3 hover:bg-slate-50/60 transition-colors cursor-pointer"
                >
                  <div className="flex justify-between items-center gap-3 w-full">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex items-center justify-center w-7 h-7 rounded-lg font-black text-xs ${
                          isCorrect
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : isSkipped
                            ? 'bg-slate-100 text-slate-600 border border-slate-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {displayIndex}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black tracking-wide uppercase border ${
                          isCorrect
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isSkipped
                            ? 'bg-slate-100 text-slate-600 border-slate-300'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>{t('results.correctLabel')}</span>
                          </>
                        ) : isSkipped ? (
                          <>
                            <Minus className="w-3 h-3 text-slate-500" />
                            <span>{t('results.skippedLabel')}</span>
                          </>
                        ) : (
                          <>
                            <X className="w-3 h-3 text-rose-600" />
                            <span>{t('results.incorrectLabel')}</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`font-black text-sm ${
                          isCorrect ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        +{q.pointsAwarded} / {q.maxPoints} {t('results.pointsLabel')}
                      </span>
                      <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-slate-900 font-bold text-base leading-snug pr-4">
                    {q.questionText}
                  </p>
                </button>

                {isExpanded && (
                  <div className="px-5 pb-6 sm:px-6 pt-2 border-t border-slate-100 bg-slate-50/40 flex flex-col gap-4">
                    {isSkipped ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        <div className="p-4 rounded-xl border bg-slate-100/80 border-slate-200/90 flex flex-col justify-center">
                          <span className="text-[11px] font-black uppercase tracking-wider block mb-1.5 text-slate-500">
                            {t('results.yourAnswer')}
                          </span>
                          <div className="text-sm font-bold text-slate-500 italic flex items-center gap-1.5">
                            <Minus className="w-4 h-4 text-slate-400" />
                            <span>{t('results.unansweredLabel')}</span>
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/80">
                          <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 block mb-1.5">
                            {t('results.correctAnswer')}
                          </span>
                          <div className="text-sm font-bold text-slate-900 break-words">
                            <AnswerDisplay answerData={q.correctAnswer} question={q} isCorrect={true} />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`grid grid-cols-1 ${
                          !isCorrect ? 'md:grid-cols-2' : ''
                        } gap-4 pt-2`}
                      >
                        <div
                          className={`p-4 rounded-xl border ${
                            isCorrect
                              ? 'bg-emerald-50/60 border-emerald-200/80'
                              : 'bg-rose-50/60 border-rose-200/80'
                          }`}
                        >
                          <span
                            className={`text-[11px] font-black uppercase tracking-wider block mb-1.5 ${
                              isCorrect ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {t('results.yourAnswer')}
                          </span>
                          <div className="text-sm font-bold text-slate-900 break-words">
                            <AnswerDisplay
                              answerData={q.submittedAnswer}
                              question={q}
                              isCorrect={isCorrect}
                            />
                          </div>
                        </div>

                        {!isCorrect && (
                          <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/80">
                            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 block mb-1.5">
                              {t('results.correctAnswer')}
                            </span>
                            <div className="text-sm font-bold text-slate-900 break-words">
                              <AnswerDisplay
                                answerData={q.correctAnswer}
                                question={q}
                                isCorrect={true}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {q.explanation && (
                      <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-100 flex items-start gap-3">
                        <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                          <Lightbulb className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="text-[11px] font-black uppercase tracking-wider text-indigo-700 block mb-0.5">
                            {t('results.explanation')}
                          </span>
                          <p className="text-slate-700 text-xs sm:text-sm font-medium leading-relaxed">
                            {q.explanation}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
