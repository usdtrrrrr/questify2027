'use client';

import { Suspense, useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { 
  Loader2, 
  ChevronDown, 
  ChevronUp, 
  Maximize2, 
  Minimize2,
  BarChart3,
  Cpu,
  Users,
  ShieldCheck,
  Sparkles,
  Share2,
  Database,
  Target
} from 'lucide-react';
import { motion } from 'motion/react';
import { GradeResult } from '@/lib/grading';
import { useLanguage } from '@/lib/i18n/LanguageContext';

function getCategoryTier(percent: number, locale: string) {
  const isVi = locale === 'vi';
  if (percent >= 90) {
    return {
      label: isVi ? 'Xuất sắc' : 'Mastered',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
      iconBg: 'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
      bar: 'bg-gradient-to-r from-emerald-500 to-teal-500 shadow-xs shadow-emerald-500/20',
      cardBorder: 'border-slate-200/90 dark:border-slate-800 hover:border-emerald-400/60',
      statusText: 'text-emerald-600 dark:text-emerald-400'
    };
  }
  if (percent >= 70) {
    return {
      label: isVi ? 'Thành thạo' : 'Proficient',
      badge: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
      iconBg: 'bg-indigo-100/80 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300',
      bar: 'bg-gradient-to-r from-indigo-500 to-blue-500 shadow-xs shadow-indigo-500/20',
      cardBorder: 'border-slate-200/90 dark:border-slate-800 hover:border-indigo-400/60',
      statusText: 'text-indigo-600 dark:text-indigo-400'
    };
  }
  if (percent >= 40) {
    return {
      label: isVi ? 'Đang tiến bộ' : 'Developing',
      badge: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
      iconBg: 'bg-amber-100/80 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
      bar: 'bg-gradient-to-r from-amber-500 to-orange-400 shadow-xs shadow-amber-500/20',
      cardBorder: 'border-slate-200/90 dark:border-slate-800 hover:border-amber-400/60',
      statusText: 'text-amber-600 dark:text-amber-400'
    };
  }
  if (percent > 0) {
    return {
      label: isVi ? 'Cần cải thiện' : 'Needs Practice',
      badge: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
      iconBg: 'bg-rose-100/80 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300',
      bar: 'bg-gradient-to-r from-rose-500 to-red-500 shadow-xs shadow-rose-500/20',
      cardBorder: 'border-slate-200/90 dark:border-slate-800 hover:border-rose-400/60',
      statusText: 'text-rose-600 dark:text-rose-400'
    };
  }
  return {
    label: isVi ? 'Chưa đạt điểm' : 'No Points Yet',
    badge: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/80 dark:text-slate-400 dark:border-slate-700',
    iconBg: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
    bar: 'bg-slate-300 dark:bg-slate-700',
    cardBorder: 'border-slate-200/90 dark:border-slate-800 hover:border-slate-300',
    statusText: 'text-slate-500 dark:text-slate-400'
  };
}

function getCategoryIcon(categoryName: string) {
  const lower = (categoryName || '').toLowerCase();
  if (lower.includes('tech') || lower.includes('công nghệ') || lower.includes('software') || lower.includes('digital') || lower.includes('code')) {
    return Cpu;
  }
  if (lower.includes('collab') || lower.includes('hợp tác') || lower.includes('team') || lower.includes('nhóm')) {
    return Users;
  }
  if (lower.includes('citizen') || lower.includes('safe') || lower.includes('an toàn') || lower.includes('security') || lower.includes('bảo mật')) {
    return ShieldCheck;
  }
  if (lower.includes('content') || lower.includes('sáng tạo') || lower.includes('creation') || lower.includes('write')) {
    return Sparkles;
  }
  if (lower.includes('comm') || lower.includes('giao tiếp') || lower.includes('media') || lower.includes('share')) {
    return Share2;
  }
  if (lower.includes('info') || lower.includes('thông tin') || lower.includes('data') || lower.includes('dữ liệu') || lower.includes('manage') || lower.includes('quản lý')) {
    return Database;
  }
  return Target;
}

interface ExtendedGradeResult extends GradeResult {
  _id?: string;
  levelId?: string;
  submittedAt?: string | Date;
}

function ResultsContent() {
  const searchParams = useSearchParams();
  const idFromUrl = searchParams.get('id');
  const { t, locale } = useLanguage();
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
        <section className="flex flex-col gap-5" id="category-breakdown-section" aria-label={t('results.categoryBreakdown')}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/60">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shadow-xs">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl sm:text-2xl font-black text-foreground tracking-tight" id="category-breakdown-heading">
                  {t('results.categoryBreakdown')}
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-muted-foreground">
                  {locale === 'vi' 
                    ? 'Đánh giá năng lực chuẩn hóa trên thang đo 100% cho từng danh mục'
                    : 'Standardized 100% competency scale evaluation per category'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="px-3 py-1 rounded-full bg-muted text-foreground font-black text-xs">
                {result.categoryScores.length} {locale === 'vi' ? 'danh mục' : (result.categoryScores.length === 1 ? 'category' : 'categories')}
              </span>
              <span className="px-3 py-1 rounded-full bg-primary/10 text-primary font-black text-xs">
                Scale 0 - 100%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5" id="category-breakdown-grid">
            {result.categoryScores.map((cat, idx) => {
              const catPercent = cat.maxScore > 0 
                ? Math.min(100, Math.max(0, Math.round((cat.score / cat.maxScore) * 100))) 
                : 0;
              const tier = getCategoryTier(catPercent, locale);
              const IconComponent = getCategoryIcon(cat.category);

              return (
                <motion.div
                  key={cat.category}
                  id={`category-breakdown-card-${idx}`}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: idx * 0.06, ease: 'easeOut' }}
                  className={`bg-card rounded-2xl border-2 p-5 flex flex-col gap-4 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 ${tier.cardBorder}`}
                >
                  {/* Category Title & Status Pill */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${tier.iconBg}`}>
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-foreground text-sm sm:text-base leading-snug truncate" title={cat.category} id={`category-name-${idx}`}>
                          {cat.category}
                        </h4>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className={`text-[11px] font-extrabold uppercase tracking-wider ${tier.statusText}`} id={`category-status-${idx}`}>
                            {tier.label}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Percentage Display Pill */}
                    <div 
                      id={`category-percent-${idx}`}
                      className={`px-3 py-1 rounded-xl border text-base sm:text-lg font-black tracking-tight shrink-0 shadow-xs ${tier.badge}`}
                    >
                      {catPercent}%
                    </div>
                  </div>

                  {/* Points Breakdown & Scale Info */}
                  <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground pt-0.5">
                    <div className="flex items-baseline gap-1" id={`category-points-${idx}`}>
                      <span className="font-black text-foreground text-sm">{cat.score}</span>
                      <span className="opacity-70">/ {cat.maxScore} {t('results.pointsLabel').toLowerCase()}</span>
                    </div>
                    <span className="text-[11px] font-bold text-muted-foreground/80">
                      {catPercent >= 100 
                        ? (locale === 'vi' ? 'Điểm tối đa' : 'Full Score') 
                        : (locale === 'vi' ? `${cat.maxScore - cat.score} điểm còn lại` : `${cat.maxScore - cat.score} pts to max`)}
                    </span>
                  </div>

                  {/* 100% Scale Animated Progress Bar */}
                  <div className="flex flex-col gap-1.5 mt-auto pt-1">
                    <div className="relative w-full h-3 bg-slate-100 dark:bg-slate-800/90 rounded-full overflow-hidden p-0.5 border border-slate-200/80 dark:border-slate-700/80">
                      <motion.div
                        id={`category-bar-${idx}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${catPercent}%` }}
                        transition={{ duration: 0.85, delay: 0.15 + idx * 0.08, ease: [0.25, 1, 0.5, 1] }}
                        className={`h-full rounded-full ${tier.bar}`}
                      />
                    </div>
                    {/* Scale Axis Markers */}
                    <div className="flex justify-between items-center text-[10px] font-bold text-muted-foreground/60 px-0.5">
                      <span>0%</span>
                      <span className="text-[9px] uppercase tracking-wider font-extrabold opacity-70">100% Scale</span>
                      <span>100%</span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>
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
