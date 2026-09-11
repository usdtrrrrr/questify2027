'use client';

import { Suspense, useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, ChevronDown, ChevronUp, Maximize2, Minimize2 } from 'lucide-react';
import { GradeResult } from '@/lib/grading';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface ExtendedGradeResult extends GradeResult {
  _id?: string;
  levelId?: string;
  submittedAt?: string | Date;
}

function ResultsContent() {
  const searchParams = useSearchParams();
  const idFromUrl = searchParams.get('id');
  const { t } = useLanguage();
  const [result, setResult] = useState<ExtendedGradeResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Accordion state
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});
  const [isAllExpanded, setIsAllExpanded] = useState(false);

  useEffect(() => {
    let resultId = idFromUrl;
    if (!resultId && typeof window !== 'undefined') {
      resultId = sessionStorage.getItem('questResultId');
    }

    let isMounted = true;

    if (!resultId) {
      setTimeout(() => {
        if (isMounted) {
          setLoading(false);
        }
      }, 0);
      return () => {
        isMounted = false;
      };
    }

    async function loadResult(targetId: string) {
      try {
        const res = await fetch(`/api/results/${encodeURIComponent(targetId)}`);
        const data = await res.json();
        if (!isMounted) return;

        if (res.ok) {
          setResult(data);
        } else {
          setError(data.error || 'Failed to load results');
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || 'An error occurred loading results');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadResult(resultId);

    return () => {
      isMounted = false;
    };
  }, [idFromUrl]);

  const toggleQuestion = (id: string) => {
    setExpandedQuestions(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAll = () => {
    if (!result?.questionResults) return;
    const newState = !isAllExpanded;
    setIsAllExpanded(newState);
    
    const newExpandedState: Record<string, boolean> = {};
    result.questionResults.forEach((q, idx) => {
      newExpandedState[q.id || String(idx)] = newState;
    });
    setExpandedQuestions(newExpandedState);
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh]">
        <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-6"></div>
        <h2 className="text-2xl font-black text-foreground animate-pulse">Loading Results...</h2>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh] text-center px-6">
        <h2 className="text-3xl font-black text-foreground mb-4">Results Not Found</h2>
        <p className="text-muted-foreground text-lg max-w-md mb-8">{error || 'Could not load your quest results.'}</p>
        <Link 
          href="/quests" 
          className="px-8 py-3 bg-primary text-primary-foreground font-bold rounded-xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
        >
          Return to Quests
        </Link>
      </div>
    );
  }

  const renderAnswer = (q: any, answerData: unknown) => {
    if (answerData === undefined || answerData === null) {
      return <span className="italic text-muted-foreground">{t('results.unansweredLabel')}</span>;
    }

    const arr = Array.isArray(answerData) ? answerData : [answerData];
    if (arr.length === 0) {
      return <span className="italic text-muted-foreground">{t('results.unansweredLabel')}</span>;
    }

    if (q.questionType === 'ordering') {
      return (
        <ol className="list-decimal list-inside space-y-2">
          {arr.map((a, i) => (
            <li key={i}>{String(a)}</li>
          ))}
        </ol>
      );
    }

    if (q.questionType === 'hotspot') {
      return (
        <ul className="list-disc list-inside space-y-2">
          {arr.map((a, i) => {
            const id = String(a);
            const zone = q.zones?.find((z: any) => z.id === id);
            return <li key={i}>{zone ? zone.label : id}</li>;
          })}
        </ul>
      );
    }

    if (
      q.questionType === 'svg_coloring' ||
      q.questionType === 'coloring' ||
      q.questionType === 'target_identification'
    ) {
      if (typeof answerData === 'object' && answerData !== null && !Array.isArray(answerData)) {
        const obj = answerData as any;
        const coloredPaths = obj.coloredPathIds || [];
        const robotCount = coloredPaths.filter((id: string) => id.startsWith('robot-') || id.includes('robot')).length;
        const girlCount = coloredPaths.filter((id: string) => id.startsWith('girl-') || id.includes('girl')).length;
        const dogCount = coloredPaths.filter((id: string) => id.startsWith('dog-') || id.includes('dog')).length;
        
        return (
          <div className="space-y-1.5 text-xs font-semibold">
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded ${robotCount > 0 ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}`}>
                {t('results.robotLabel')}: {t('results.sectionsPainted', { count: robotCount, plural: robotCount === 1 ? '' : 's' })}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded ${girlCount > 0 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'}`}>
                {t('results.girlLabel')}: {t('results.sectionsPainted', { count: girlCount, plural: girlCount === 1 ? '' : 's' })}
              </span>
              <span className={`px-2 py-0.5 rounded ${dogCount > 0 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'}`}>
                {t('results.puppyLabel')}: {t('results.sectionsPainted', { count: dogCount, plural: dogCount === 1 ? '' : 's' })}
              </span>
            </div>
          </div>
        );
      }

      return (
        <ul className="list-disc list-inside space-y-1">
          {arr.map((a, i) => (
            <li key={i}>{String(a)}</li>
          ))}
        </ul>
      );
    }

    // Default for matching, multiple_true_false, matrix_choice, single_choice, multiple_choice
    return (
      <ul className="list-disc list-inside space-y-2">
        {arr.map((a, i) => {
          const str = String(a);
          if (str.includes('|')) {
            const [term, ...defParts] = str.split('|');
            return (
              <li key={i}>
                <span className="font-bold">{term}</span>{' '}
                <span className="text-muted-foreground mx-1">→</span>{' '}
                <span className="text-muted-foreground">{defParts.join('|')}</span>
              </li>
            );
          }
          return <li key={i}>{str}</li>;
        })}
      </ul>
    );
  };

  const percentage = result.maxPossibleScore > 0 
    ? Math.round((result.totalScore / result.maxPossibleScore) * 100) 
    : 0;

  return (
    <div className="w-full max-w-5xl mx-auto self-center flex flex-col gap-10">
      
      {/* Header / Top Score */}
      <div className="bg-card rounded-[2rem] border-4 border-border p-10 flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-48 h-48 bg-warning rounded-full opacity-10"></div>
        
        <div className="flex flex-col gap-2 relative z-10 text-center md:text-left">
          <h2 className="text-4xl font-black text-foreground">{t('results.header')}</h2>
          <p className="text-primary font-bold text-lg">{t('results.subtitle')}</p>
        </div>

        <div className="flex items-center gap-6 relative z-10">
          <div className="flex flex-col items-end">
            <div className="text-6xl font-black text-foreground">
              {percentage}%
            </div>
            <div className="text-muted-foreground font-bold">
              {result.totalScore} / {result.maxPossibleScore} {t('results.pointsLabel')}
            </div>
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      {result.categoryScores && result.categoryScores.length > 0 && (
        <div className="flex flex-col gap-4">
          <h3 className="text-xl font-black text-foreground uppercase tracking-wider">{t('results.categoryBreakdown')}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.categoryScores.map(cat => {
              const catPercent = cat.maxScore > 0 ? Math.round((cat.score / cat.maxScore) * 100) : 0;
              return (
                <div key={cat.category} className="bg-card p-5 rounded-2xl border-2 border-border flex flex-col gap-3">
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-bold text-foreground text-sm leading-tight">{cat.category}</span>
                    <span className="font-black text-primary text-sm">{cat.score}/{cat.maxScore}</span>
                  </div>
                  <div className="w-full h-2 bg-muted rounded-full overflow-hidden mt-auto">
                    <div 
                      className="h-full bg-warning rounded-full transition-all duration-500" 
                      style={{ width: `${catPercent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Question Review */}
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between mt-4">
          <h3 className="text-xl font-black text-foreground uppercase tracking-wider">{t('results.detailedReview')}</h3>
          <button 
            onClick={toggleAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold text-primary hover:bg-primary/10 transition-colors"
          >
            {isAllExpanded ? (
              <><Minimize2 className="w-4 h-4" /> Collapse All</>
            ) : (
              <><Maximize2 className="w-4 h-4" /> Expand All</>
            )}
          </button>
        </div>
        
        <div className="flex flex-col gap-6">
          {result.questionResults && result.questionResults.map((q, idx) => {
            const isCorrect = q.correct;
            const qId = q.id || String(idx);
            const isExpanded = expandedQuestions[qId];
            
            return (
              <div 
                key={qId} 
                className={`rounded-[2rem] border-4 flex flex-col overflow-hidden transition-all duration-200 ${
                  isCorrect 
                    ? 'bg-success/5 border-success/30' 
                    : 'bg-destructive/5 border-destructive/30'
                }`}
              >
                <button 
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

                  <h4 className="text-lg font-bold text-foreground mt-2 whitespace-pre-wrap pr-8">
                    {q.questionText}
                  </h4>
                </button>

                {isExpanded && (
                  <div className="px-6 pb-6 md:px-8 md:pb-8 animate-in slide-in-from-top-4 fade-in duration-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                      <div className="p-4 rounded-xl border-2 bg-card border-border">
                        <div className="text-[10px] font-bold uppercase tracking-wider mb-2 text-muted-foreground">{t('results.yourAnswer')}</div>
                        <div className="font-medium text-sm text-foreground">
                          {renderAnswer(q, q.submittedAnswer)}
                        </div>
                      </div>
                      
                      {!isCorrect && (
                        <div className="p-4 rounded-xl border-2 bg-card border-border">
                          <div className="text-[10px] font-bold uppercase tracking-wider mb-2 text-muted-foreground">{t('results.correctAnswer')}</div>
                          <div className="font-medium text-sm text-foreground">
                            {renderAnswer(q, q.correctAnswer)}
                          </div>
                        </div>
                      )}
                    </div>

                    {q.explanation && (
                      <div className="mt-4 p-4 bg-card/60 rounded-xl border border-border">
                        <div className="text-[10px] font-bold uppercase tracking-wider mb-2 text-muted-foreground">{t('results.explanation')}</div>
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

      <div className="flex flex-wrap justify-center gap-4 mt-8 mb-12">
        <Link 
          href="/quests"
          className="px-8 py-4 bg-primary text-primary-foreground font-black rounded-2xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/30 flex items-center gap-2"
        >
          {t('results.exploreMore')} <span className="text-xl">⚡</span>
        </Link>
        <Link 
          href="/"
          className="px-8 py-4 bg-card text-primary border-2 border-border font-black rounded-2xl hover:bg-muted transition-colors flex items-center gap-2"
        >
          {t('results.returnHome')} <span className="text-xl">🏠</span>
        </Link>
      </div>

    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-3xl mx-auto self-center flex flex-col items-center justify-center flex-1 py-20">
          <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
          <p className="text-foreground font-bold text-lg">Loading quest results...</p>
        </div>
      }
    >
      <ResultsContent />
    </Suspense>
  );
}
