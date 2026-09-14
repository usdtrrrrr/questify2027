'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Maximize2, Minimize2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { AnswerDisplay } from './AnswerDisplay';

interface QuestionReviewSectionProps {
  questionResults?: any[];
}

export function QuestionReviewSection({ questionResults }: QuestionReviewSectionProps) {
  const { t } = useLanguage();
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});
  const [isAllExpanded, setIsAllExpanded] = useState(false);

  if (!questionResults || questionResults.length === 0) return null;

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
    <div className="flex flex-col gap-6" id="question-review-section">
      <div className="flex items-center justify-between mt-4">
        <h3 className="text-xl font-black text-foreground uppercase tracking-wider" id="question-review-heading">
          {t('results.detailedReview')}
        </h3>
        <button 
          id="toggle-all-questions-btn"
          onClick={toggleAll}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer"
        >
          {isAllExpanded ? (
            <><Minimize2 className="w-4 h-4" /> Collapse All</>
          ) : (
            <><Maximize2 className="w-4 h-4" /> Expand All</>
          )}
        </button>
      </div>
      
      <div className="flex flex-col gap-6" id="questions-list">
        {questionResults.map((q, idx) => {
          const isCorrect = q.correct;
          const qId = q.id || String(idx);
          const isExpanded = expandedQuestions[qId];
          
          return (
            <div 
              key={qId} 
              id={`question-result-card-${idx}`}
              className={`rounded-[2rem] border-4 flex flex-col overflow-hidden transition-all duration-200 ${
                isCorrect 
                  ? 'bg-success/5 border-success/30' 
                  : 'bg-destructive/5 border-destructive/30'
              }`}
            >
              <button 
                id={`toggle-question-btn-${idx}`}
                onClick={() => toggleQuestion(qId)}
                className="w-full text-left p-6 md:p-8 flex flex-col gap-4 focus:outline-none focus:bg-foreground/5 transition-colors cursor-pointer"
              >
                <div className="flex justify-between items-start gap-4 w-full">
                  <div className="flex items-center gap-3">
                    <span className={`flex items-center justify-center w-8 h-8 rounded-full font-black text-sm ${
                      isCorrect ? 'bg-success text-success-foreground' : 'bg-destructive text-destructive-foreground'
                    }`}>
                      {idx + 1}
                    </span>
                    <span className={`font-black uppercase tracking-wider text-sm ${
                      isCorrect ? 'text-success' : 'text-destructive'
                    }`}>
                      {isCorrect ? t('results.correctLabel') : t('results.incorrectLabel')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`font-bold text-sm ${
                      isCorrect ? 'text-success' : 'text-destructive'
                    }`}>
                      {q.pointsAwarded} / {q.maxPoints} pts
                    </span>
                    {isExpanded ? (
                      <ChevronUp className={`w-5 h-5 ${isCorrect ? 'text-success' : 'text-destructive'}`} />
                    ) : (
                      <ChevronDown className={`w-5 h-5 ${isCorrect ? 'text-success' : 'text-destructive'}`} />
                    )}
                  </div>
                </div>

                <h4 className="text-lg font-bold text-foreground mt-2 whitespace-pre-wrap pr-8" id={`question-text-${idx}`}>
                  {q.questionText}
                </h4>
              </button>

              {isExpanded && (
                <div 
                  id={`question-details-${idx}`}
                  className="px-6 pb-6 md:px-8 md:pb-8 animate-in slide-in-from-top-4 fade-in duration-200"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                    <div className="p-4 rounded-xl border-2 bg-card border-border">
                      <div className="text-[10px] font-bold uppercase tracking-wider mb-2 text-muted-foreground">
                        {t('results.yourAnswer')}
                      </div>
                      <div className="font-medium text-sm text-foreground">
                        <AnswerDisplay question={q} answerData={q.submittedAnswer} />
                      </div>
                    </div>
                    
                    {!isCorrect && (
                      <div className="p-4 rounded-xl border-2 bg-card border-border">
                        <div className="text-[10px] font-bold uppercase tracking-wider mb-2 text-muted-foreground">
                          {t('results.correctAnswer')}
                        </div>
                        <div className="font-medium text-sm text-foreground">
                          <AnswerDisplay question={q} answerData={q.correctAnswer} />
                        </div>
                      </div>
                    )}
                  </div>

                  {q.explanation && (
                    <div className="mt-4 p-4 bg-card/60 rounded-xl border border-border" id={`question-explanation-${idx}`}>
                      <div className="text-[10px] font-bold uppercase tracking-wider mb-2 text-muted-foreground">
                        {t('results.explanation')}
                      </div>
                      <p className="text-sm font-medium text-muted-foreground leading-relaxed whitespace-pre-wrap">
                        {q.explanation}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
