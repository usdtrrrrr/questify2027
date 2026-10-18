// components/results/QuestionReviewSection.tsx — Single-column question review accordion with combined status-score chip, collapsible explanation below question prompt, and Mistakes-Only toggle
'use client';

import React, { useState } from 'react';
import {
  Check,
  X,
  HelpCircle,
  Filter,
  ChevronDown,
  ChevronUp,
  SkipForward,
  Eye,
  ListFilter
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { QuestionResult } from '@/lib/grading';
import {
  ExtendedGradeResult,
  ReviewFilterType,
  isAnswerEmpty,
  getQuestionReviewStatus,
  computeQuestionBreakdownStats
} from './types';
import { AnswerDisplay } from './AnswerDisplay';

export { isAnswerEmpty, getQuestionReviewStatus, computeQuestionBreakdownStats };

export interface QuestionReviewSectionProps {
  questionResults?: QuestionResult[];
  result?: ExtendedGradeResult;
  filter?: ReviewFilterType;
  setFilter?: (f: ReviewFilterType) => void;
}

export const QuestionReviewSection: React.FC<QuestionReviewSectionProps> = ({
  questionResults: propQuestionResults,
  result,
  filter: controlledFilter,
  setFilter: controlledSetFilter
}) => {
  const { t } = useLanguage();
  // Default filter: 'incorrect' ("Sai")
  const [internalFilter, setInternalFilter] = useState<ReviewFilterType>('incorrect');
  const filter = controlledFilter ?? internalFilter;
  const setFilter = controlledSetFilter ?? setInternalFilter;

  // Collapsed by default
  const [isExpanded, setIsExpanded] = useState(false);
  const [currentWrongCursor, setCurrentWrongCursor] = useState(0);
  // Global toggle: "Chỉ hiện chỗ sai / Hiện đầy đủ"
  const [onlyShowWrong, setOnlyShowWrong] = useState(false);
  // Per-question collapsible explanation state (collapsed by default)
  const [openExplanations, setOpenExplanations] = useState<Record<number, boolean>>({});

  const rawList: Array<Record<string, unknown>> = (propQuestionResults ??
    result?.questionResults ??
    result?.questionsWithAnswers ??
    []) as unknown as Array<Record<string, unknown>>;

  if (!rawList || rawList.length === 0) {
    return null;
  }

  const stats = computeQuestionBreakdownStats(rawList as any);

  const filteredQuestions = rawList
    .map((item, index) => ({ item, originalIndex: index }))
    .filter(({ item }) => {
      const status = getQuestionReviewStatus(item as any);
      if (filter === 'all') return true;
      return status === filter;
    });

  const wrongIndices = rawList
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => getQuestionReviewStatus(item as any) === 'incorrect')
    .map(({ idx }) => idx);

  const handleJumpToNextWrong = () => {
    if (wrongIndices.length === 0) return;
    if (!isExpanded) {
      setIsExpanded(true);
    }
    if (filter !== 'incorrect' && filter !== 'all') {
      setFilter('incorrect');
    }
    const targetIdx = wrongIndices[currentWrongCursor % wrongIndices.length];
    setCurrentWrongCursor((prev) => (prev + 1) % wrongIndices.length);

    setTimeout(() => {
      const el = document.getElementById(`review-question-${targetIdx}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  const toggleExplanation = (qIndex: number) => {
    setOpenExplanations((prev) => ({
      ...prev,
      [qIndex]: !prev[qIndex]
    }));
  };

  return (
    <div
      id="question-review-section"
      className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden"
    >
      {/* Header Bar with Collapse/Expand, Mistakes-Only Switch, Jump to Next Wrong, & Filter Pills */}
      <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center justify-between sm:justify-start gap-3">
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
              {t('results.questionReview')}
            </h2>
            <button
              type="button"
              id="toggle-review-accordion-btn"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {isExpanded ? (
                <>
                  <span>{t('results.collapseReviewSection')}</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <span>{t('results.expandReviewSection', { count: stats.total })}</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Global Switch: Chỉ hiện chỗ sai / Hiện đầy đủ */}
            <button
              type="button"
              id="toggle-only-show-wrong-btn"
              onClick={() => {
                if (!isExpanded) setIsExpanded(true);
                setOnlyShowWrong((prev) => !prev);
              }}
              aria-pressed={onlyShowWrong}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                onlyShowWrong
                  ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <ListFilter className="w-3.5 h-3.5" />
              <span>
                {onlyShowWrong ? t('results.onlyShowMistakes') : t('results.showFullDetails')}
              </span>
            </button>

            {wrongIndices.length > 0 && (
              <button
                type="button"
                id="jump-to-next-wrong-btn"
                onClick={handleJumpToNextWrong}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>{t('results.jumpToNextWrong')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl self-start">
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setIsExpanded(true);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              filter === 'all'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t('results.filterAll')} ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('correct');
              setIsExpanded(true);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              filter === 'correct'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${filter === 'correct' ? 'bg-white' : 'bg-emerald-500'}`} />
            {t('results.filterCorrect')} ({stats.correct})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('incorrect');
              setIsExpanded(true);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              filter === 'incorrect'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${filter === 'incorrect' ? 'bg-white' : 'bg-rose-500'}`} />
            {t('results.filterIncorrect')} ({stats.incorrect})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('skipped');
              setIsExpanded(true);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              filter === 'skipped'
                ? 'bg-slate-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${filter === 'skipped' ? 'bg-white' : 'bg-slate-400'}`} />
            {t('results.filterSkipped')} ({stats.skipped})
          </button>
        </div>
      </div>

      {/* Collapsible Question List Body */}
      {isExpanded && (
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {filteredQuestions.map(({ item, originalIndex: qIndex }) => {
            const status = getQuestionReviewStatus(item as any);
            const isSkipped = status === 'skipped';
            const isCorrect = status === 'correct';

            const earnedPoints = Number(
              item.pointsAwarded ?? item.earnedPoints ?? (isCorrect ? 10 : 0)
            );
            const maxPoints = Number(item.maxPoints ?? 10);
            const isPartial = !isSkipped && !isCorrect && earnedPoints > 0 && earnedPoints < maxPoints;

            let statusChipBg =
              'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-800/50';
            let statusText = t('results.statusIncorrect');
            let StatusIcon = X;

            if (isCorrect) {
              statusChipBg =
                'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/50';
              statusText = t('results.statusCorrect');
              StatusIcon = Check;
            } else if (isPartial) {
              statusChipBg =
                'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/50';
              statusText = t('results.statusPartial');
              StatusIcon = HelpCircle;
            } else if (isSkipped) {
              statusChipBg =
                'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700';
              statusText = t('results.statusSkipped');
              StatusIcon = HelpCircle;
            }

            const nestedQ = (item.question || {}) as Record<string, unknown>;
            const qContent = (nestedQ.content || {}) as Record<string, unknown>;
            const questionText = String(
              item.questionText ||
                nestedQ.question_text ||
                qContent.questionText ||
                qContent.text ||
                nestedQ.title ||
                ''
            );
            const categoryText = String(item.category || nestedQ.category || '');
            const explanationText = String(
              item.explanation || nestedQ.explanation || qContent.explanation || ''
            ).trim();
            const isExplanationOpen = Boolean(openExplanations[qIndex]);

            const submittedAns =
              'submittedAnswer' in item ? item.submittedAnswer : item.userAnswer;
            const correctAns =
              'correctAnswer' in item ? item.correctAnswer : nestedQ.correct_answer;

            return (
              <div
                key={qIndex}
                id={`review-question-${qIndex}`}
                className="p-5 sm:p-6 hover:bg-slate-50/40 dark:hover:bg-slate-800/15 transition-colors scroll-mt-24"
              >
                {/* Question Header: Question Number + ONE Combined Status & Score Chip */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-800 text-white font-black text-xs">
                      {t('results.questionNum', { num: qIndex + 1 })}
                    </span>

                    {/* Single Merged Status + Score Chip */}
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${statusChipBg}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>{statusText}</span>
                      <span className="opacity-40">•</span>
                      <span>
                        {t('results.pointsChip', {
                          earned: earnedPoints,
                          max: maxPoints
                        })}
                      </span>
                    </span>
                  </div>

                  {categoryText && (
                    <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-0.5 rounded-md">
                      {categoryText}
                    </span>
                  )}
                </div>

                {/* Question Prompt */}
                <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 mb-2.5 leading-relaxed">
                  {questionText}
                </div>

                {/* Collapsible Explanation Placed Immediately Below Question Prompt */}
                {explanationText && (
                  <div className="mb-3.5">
                    <button
                      type="button"
                      onClick={() => toggleExplanation(qIndex)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50/80 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-200/60 dark:border-indigo-800/50 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>
                        {isExplanationOpen
                          ? t('results.hideExplanation')
                          : t('results.showExplanation')}
                      </span>
                      {isExplanationOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {isExplanationOpen && (
                      <div className="mt-2 bg-indigo-50/50 dark:bg-indigo-950/25 border border-indigo-100 dark:border-indigo-900/40 rounded-xl p-3.5 flex gap-2.5 items-start">
                        <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                          <span className="font-bold text-indigo-950 dark:text-indigo-200 mr-1.5">
                            {t('results.explanation')}:
                          </span>
                          {explanationText}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Unified Single-Column Answer Review */}
                <div className="mt-2">
                  <AnswerDisplay
                    question={(Object.keys(nestedQ).length > 0 ? nestedQ : item) as Record<string, unknown>}
                    questionType={String(item.questionType || nestedQ.question_type || nestedQ.type || '')}
                    submittedAnswer={submittedAns}
                    correctAnswer={correctAns}
                    options={(item.options || nestedQ.options) as any}
                    statements={(item.statements || nestedQ.statements) as any}
                    zones={(item.zones || nestedQ.zones) as any}
                    imageUrl={String(item.imageUrl || item.image_url || nestedQ.image_url || '')}
                    isCorrect={isCorrect}
                    onlyShowWrong={onlyShowWrong}
                  />
                </div>
              </div>
            );
          })}

          {filteredQuestions.length === 0 && (
            <div className="p-10 text-center">
              <Filter className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">
                {t('results.noQuestionsMatchFilter')}
              </p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="mt-3 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                {t('results.showAllQuestions')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
