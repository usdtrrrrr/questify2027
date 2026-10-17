// components/results/QuestionReviewSection.tsx — Single-column question review accordion with combined status-score chip, collapsible explanation below question prompt, and Mistakes-Only toggle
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
  SkipForward,
  Filter
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { AnswerDisplay } from './AnswerDisplay';
import {
  isAnswerEmpty,
  getQuestionReviewStatus,
  computeQuestionBreakdownStats
} from './types';

export { isAnswerEmpty, getQuestionReviewStatus, computeQuestionBreakdownStats };

interface QuestionReviewSectionProps {
  questionResults?: any[];
}

export function QuestionReviewSection({
  questionResults
}: QuestionReviewSectionProps): React.ReactElement | null {
  const { t } = useLanguage();
  // Collapsed by default, filter defaulted to 'incorrect' ("Sai")
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});
  const [expandedExplanations, setExpandedExplanations] = useState<Record<string, boolean>>({});
  const [isAllExpanded, setIsAllExpanded] = useState<boolean>(false);
  const [filter, setFilter] = useState<'all' | 'incorrect' | 'skipped' | 'correct'>('incorrect');
  const [onlyShowWrong, setOnlyShowWrong] = useState<boolean>(false);
  const [wrongPointer, setWrongPointer] = useState<number>(0);

  if (!questionResults || questionResults.length === 0) return null;

  // Single source of truth shared with ResultsHeader
  const { totalCount, correctCount, incorrectCount, skippedCount } =
    computeQuestionBreakdownStats(questionResults);

  const wrongQuestionsWithIdx = questionResults
    .map((q, idx) => ({ q, displayIndex: idx + 1, qId: q.id || String(idx + 1) }))
    .filter(({ q }) => getQuestionReviewStatus(q) === 'incorrect');

  const filteredQuestions = questionResults.filter((q) => {
    const status = getQuestionReviewStatus(q);
    if (filter === 'correct') return status === 'correct';
    if (filter === 'skipped') return status === 'skipped';
    if (filter === 'incorrect') return status === 'incorrect';
    return true;
  });

  const toggleQuestion = (id: string) => {
    setExpandedQuestions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleExplanation = (id: string) => {
    setExpandedExplanations((prev) => ({ ...prev, [id]: !prev[id] }));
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
      {/* Review Section Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h3 className="text-xl font-black text-slate-900 tracking-tight" id="question-review-heading">
            {t('results.detailedReview')}
          </h3>
          <p className="text-xs font-semibold text-slate-500">{t('results.reviewSubtitle')}</p>
        </div>

        {/* Action Controls: Filter Chips + Mistakes-Only Toggle + Next Incorrect + Expand/Collapse */}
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

          {/* Toggle Switch: Chỉ hiện chỗ sai / Hiện đầy đủ */}
          <button
            type="button"
            id="toggle-only-wrong-parts-btn"
            onClick={() => setOnlyShowWrong((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors shadow-2xs cursor-pointer ${
              onlyShowWrong
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                : 'bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>
              {onlyShowWrong ? t('results.onlyShowWrongParts') : t('results.showFullReview')}
            </span>
          </button>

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

      {/* Single-Column Questions Accordion List */}
      <div className="flex flex-col gap-3" id="questions-list">
        {filteredQuestions.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200/80 text-sm font-semibold text-slate-400">
            {t('results.noQuestionsMatchFilter')}
          </div>
        ) : (
          filteredQuestions.map((q, filteredIdx) => {
            const status = getQuestionReviewStatus(q);
            const isCorrect = status === 'correct';
            const isSkipped = status === 'skipped';
            const originalIndex = questionResults.findIndex(
              (item) => (item.id || item.questionText) === (q.id || q.questionText)
            );
            const displayIndex = originalIndex >= 0 ? originalIndex + 1 : filteredIdx + 1;
            const qId = q.id || String(displayIndex);
            const isExpanded = Boolean(expandedQuestions[qId]);
            const isExplanationOpen = Boolean(expandedExplanations[qId]);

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
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Question Number */}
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

                      {/* Single Merged Chip: Status + Points */}
                      <span
                        id={`question-status-score-chip-${displayIndex}`}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-black tracking-wide border ${
                          isCorrect
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isSkipped
                            ? 'bg-slate-100 text-slate-600 border-slate-300'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {isCorrect ? (
                          <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                        ) : isSkipped ? (
                          <Minus className="w-3 h-3 text-slate-500 shrink-0" />
                        ) : (
                          <X className="w-3 h-3 text-rose-600 shrink-0" />
                        )}
                        <span className="uppercase">
                          {isCorrect
                            ? t('results.correctLabel')
                            : isSkipped
                            ? t('results.skippedLabel')
                            : t('results.incorrectLabel')}
                        </span>
                        <span aria-hidden="true" className="opacity-40">
                          ·
                        </span>
                        <span>
                          +{q.pointsAwarded}/{q.maxPoints} {t('results.pointsLabel')}
                        </span>
                      </span>
                    </div>

                    <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </div>

                  <p className="text-slate-900 font-bold text-base leading-snug pr-4">
                    {q.questionText}
                  </p>
                </button>

                {isExpanded && (
                  <div className="px-5 pb-6 sm:px-6 pt-3 border-t border-slate-100 bg-slate-50/40 flex flex-col gap-3.5">
                    {/* Explanation placed immediately below question prompt, collapsed by default */}
                    {q.explanation && (
                      <div className="flex flex-col gap-2">
                        <button
                          type="button"
                          id={`toggle-explanation-btn-${displayIndex}`}
                          onClick={() => toggleExplanation(qId)}
                          className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 transition-colors cursor-pointer"
                        >
                          <Lightbulb className="w-3.5 h-3.5 text-indigo-600" />
                          <span>
                            {isExplanationOpen
                              ? t('results.hideExplanation')
                              : t('results.showExplanation')}
                          </span>
                        </button>

                        {isExplanationOpen && (
                          <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs sm:text-sm text-slate-700 font-medium leading-relaxed">
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Single-Column Unified Answer Review */}
                    <div className="w-full">
                      <AnswerDisplay
                        question={q}
                        answerData={q.submittedAnswer}
                        correctAnswerData={q.correctAnswer}
                        isYourAnswer={true}
                        isCorrect={isCorrect}
                        isSkipped={isSkipped}
                        onlyShowWrong={onlyShowWrong}
                      />
                    </div>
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
