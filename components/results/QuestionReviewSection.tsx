'use client';

import { useState } from 'react';
import { 
  ChevronDown, 
  ChevronUp, 
  Maximize2, 
  Minimize2, 
  Check, 
  X, 
  Minus,
  MinusCircle,
  Lightbulb
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { AnswerDisplay } from './AnswerDisplay';

export function isAnswerEmpty(answerData: unknown): boolean {
  if (answerData === undefined || answerData === null) return true;
  if (typeof answerData === 'string') return answerData.trim() === '';
  if (Array.isArray(answerData)) {
    if (answerData.length === 0) return true;
    return answerData.every(
      item => item === null || item === undefined || (typeof item === 'string' && item.trim() === '')
    );
  }
  if (typeof answerData === 'object') {
    const keys = Object.keys(answerData as object);
    if (keys.length === 0) return true;
    const obj = answerData as Record<string, unknown>;
    const allValuesEmpty = Object.values(obj).every(
      val => val === null || val === undefined || (typeof val === 'string' && val.trim() === '')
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

export function QuestionReviewSection({ questionResults }: QuestionReviewSectionProps) {
  const { t, locale } = useLanguage();
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});
  const [isAllExpanded, setIsAllExpanded] = useState(false);
  const [filter, setFilter] = useState<'all' | 'incorrect' | 'skipped' | 'correct'>('all');

  if (!questionResults || questionResults.length === 0) return null;

  const totalCount = questionResults.length;
  const correctCount = questionResults.filter(q => q.correct).length;
  const skippedCount = questionResults.filter(q => !q.correct && isAnswerEmpty(q.submittedAnswer)).length;
  const incorrectCount = questionResults.filter(q => !q.correct && !isAnswerEmpty(q.submittedAnswer)).length;

  const filteredQuestions = questionResults.filter(q => {
    if (filter === 'correct') return q.correct;
    if (filter === 'skipped') return !q.correct && isAnswerEmpty(q.submittedAnswer);
    if (filter === 'incorrect') return !q.correct && !isAnswerEmpty(q.submittedAnswer);
    return true;
  });

  const toggleQuestion = (id: string) => {
    setExpandedQuestions(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAll = () => {
    const newState = !isAllExpanded;
    setIsAllExpanded(newState);
    
    const newExpandedState: Record<string, boolean> = {};
    questionResults.forEach((q, idx) => {
      newExpandedState[q.id || String(idx)] = newState;
    });
    setExpandedQuestions(newExpandedState);
  };

  return (
    <div className="flex flex-col gap-5" id="question-review-section">
      {/* Review Section Header & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h3 className="text-xl font-black text-slate-900 tracking-tight" id="question-review-heading">
            {t('results.detailedReview')}
          </h3>
          <p className="text-xs font-semibold text-slate-500">
            {locale === 'vi' ? 'Xem lại từng câu hỏi, bài làm và đáp án chuẩn' : 'Detailed breakdown of every question and answer'}
          </p>
        </div>

        {/* Action Controls: Filter Chips + Expand/Collapse */}
        <div className="flex flex-wrap items-center gap-2" id="review-controls">
          {/* Filter Chips */}
          <div className="inline-flex p-1 bg-slate-100 rounded-xl text-xs font-bold" id="review-filter-chips">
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
              {locale === 'vi' ? 'Tất cả' : 'All'} ({totalCount})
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
              {locale === 'vi' ? 'Sai' : 'Incorrect'} ({incorrectCount})
            </button>
            {skippedCount > 0 && (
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
                {locale === 'vi' ? 'Chưa làm' : 'Skipped'} ({skippedCount})
              </button>
            )}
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
              {locale === 'vi' ? 'Đúng' : 'Correct'} ({correctCount})
            </button>
          </div>

          {/* Expand / Collapse All */}
          <button 
            type="button"
            id="toggle-all-questions-btn"
            onClick={toggleAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200/80 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer ml-auto sm:ml-0"
          >
            {isAllExpanded ? (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-slate-500" />
                <span>{locale === 'vi' ? 'Thu gọn' : 'Collapse All'}</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-slate-500" />
                <span>{locale === 'vi' ? 'Mở rộng' : 'Expand All'}</span>
              </>
            )}
          </button>
        </div>
      </div>
      
      {/* Questions Accordion List */}
      <div className="flex flex-col gap-3" id="questions-list">
        {filteredQuestions.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200/80 text-sm font-semibold text-slate-400">
            {locale === 'vi' ? 'Không có câu hỏi nào phù hợp với bộ lọc này.' : 'No questions match the current filter.'}
          </div>
        ) : (
          filteredQuestions.map((q, filteredIdx) => {
            const isCorrect = q.correct;
            const isSkipped = !isCorrect && isAnswerEmpty(q.submittedAnswer);
            const originalIndex = questionResults.findIndex(item => (item.id || item.questionText) === (q.id || q.questionText));
            const displayIndex = originalIndex >= 0 ? originalIndex + 1 : filteredIdx + 1;
            const qId = q.id || String(displayIndex);
            const isExpanded = expandedQuestions[qId];
            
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
                {/* Accordion Row Trigger */}
                <button 
                  type="button"
                  id={`toggle-question-btn-${displayIndex}`}
                  onClick={() => toggleQuestion(qId)}
                  className="w-full text-left p-5 sm:p-6 flex flex-col gap-3 hover:bg-slate-50/60 transition-colors cursor-pointer"
                >
                  <div className="flex justify-between items-center gap-3 w-full">
                    {/* Left: Question Badge & Result Pill */}
                    <div className="flex items-center gap-2.5">
                      <span className={`flex items-center justify-center w-7 h-7 rounded-lg font-black text-xs ${
                        isCorrect 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                          : isSkipped
                          ? 'bg-slate-100 text-slate-600 border border-slate-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {displayIndex}
                      </span>
                      
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black tracking-wide uppercase border ${
                        isCorrect
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : isSkipped
                          ? 'bg-slate-100 text-slate-600 border-slate-300'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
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

                    {/* Right: Points awarded & Chevron */}
                    <div className="flex items-center gap-3">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                        isCorrect ? 'bg-emerald-50 text-emerald-700' : isSkipped ? 'bg-slate-100 text-slate-500' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {q.pointsAwarded} / {q.maxPoints} pts
                      </span>
                      <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center">
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Question Stem Text */}
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 leading-snug whitespace-pre-wrap" id={`question-text-${displayIndex}`}>
                    {q.questionText}
                  </h4>
                </button>

                {/* Expanded Answer Comparison & Explanation */}
                {isExpanded && (
                  <div 
                    id={`question-details-${displayIndex}`}
                    className="px-5 pb-5 sm:px-6 sm:pb-6 pt-2 border-t border-slate-100 animate-in fade-in duration-200 bg-slate-50/40"
                  >
                    {isSkipped ? (
                      /* Minimalist 1-line YOUR ANSWER for skipped questions + full-width CORRECT ANSWER */
                      <div className="flex flex-col gap-3 mt-2">
                        <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-100/90 border border-slate-200/90 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                              {t('results.yourAnswer')}:
                            </span>
                            <span className="font-medium italic text-slate-500 inline-flex items-center gap-1.5">
                              <MinusCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {t('results.unansweredLabel')}
                            </span>
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-200/80 text-slate-600">
                            {t('results.skippedLabel')}
                          </span>
                        </div>

                        {/* Correct Answer takes full available width */}
                        <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/80 shadow-2xs">
                          <div className="text-[11px] font-bold uppercase tracking-wider mb-2 text-emerald-700">
                            {t('results.correctAnswer')}
                          </div>
                          <div className="font-medium text-sm text-slate-800">
                            <AnswerDisplay 
                              question={q} 
                              answerData={q.correctAnswer} 
                              isYourAnswer={false}
                              isCorrect={false}
                              correctAnswerData={q.correctAnswer}
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Standard 2-column comparison when answer was submitted */
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                        {/* Student Answer */}
                        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                          <div className="text-[11px] font-bold uppercase tracking-wider mb-2 text-slate-400">
                            {t('results.yourAnswer')}
                          </div>
                          <div className="font-medium text-sm text-slate-800">
                            <AnswerDisplay 
                              question={q} 
                              answerData={q.submittedAnswer} 
                              isYourAnswer={true}
                              isCorrect={isCorrect}
                              correctAnswerData={q.correctAnswer}
                            />
                          </div>
                        </div>
                        
                        {/* Correct Answer (shown if incorrect) */}
                        {!isCorrect && (
                          <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/80 shadow-2xs">
                            <div className="text-[11px] font-bold uppercase tracking-wider mb-2 text-emerald-700">
                              {t('results.correctAnswer')}
                            </div>
                            <div className="font-medium text-sm text-slate-800">
                              <AnswerDisplay 
                                question={q} 
                                answerData={q.correctAnswer} 
                                isYourAnswer={false}
                                isCorrect={isCorrect}
                                correctAnswerData={q.correctAnswer}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Explanation */}
                    {q.explanation && (
                      <div className="mt-3 p-4 bg-white rounded-xl border border-slate-200/80 shadow-2xs" id={`question-explanation-${displayIndex}`}>
                        <div className="text-[11px] font-bold uppercase tracking-wider mb-1.5 text-indigo-600 flex items-center gap-1.5">
                          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                          <span>{t('results.explanation')}</span>
                        </div>
                        <p className="text-xs sm:text-sm font-medium text-slate-600 leading-relaxed whitespace-pre-wrap">
                          {q.explanation}
                        </p>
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

