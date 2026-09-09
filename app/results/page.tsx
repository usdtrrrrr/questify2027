'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, Bookmark, BookmarkCheck } from 'lucide-react';
import type { GradeResult } from '@/lib/grading';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useBookmarks } from '@/hooks/useBookmarks';

interface ExtendedGradeResult extends GradeResult {
  _id?: string;
  levelId?: string;
  submittedAt?: string | Date;
}

function ResultsContent() {
  const searchParams = useSearchParams();
  const idFromUrl = searchParams.get('id');
  const { t } = useLanguage();
  const { isBookmarked, toggleBookmark } = useBookmarks();

  const [result, setResult] = useState<ExtendedGradeResult | null>(null);
  const [loading, setLoading] = useState(Boolean(idFromUrl));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let resultId = idFromUrl;
    if (!resultId && typeof window !== 'undefined') {
      resultId = sessionStorage.getItem('questResultId');
    }

    if (!resultId) {
      return;
    }

    let isMounted = true;

    async function loadResult(targetId: string) {
      try {
        const res = await fetch(`/api/results/${encodeURIComponent(targetId)}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to fetch quest result');
        }
        if (isMounted) {
          setResult(data);
          setLoading(false);
        }
      } catch (err: any) {
        if (isMounted) {
          console.error('Error loading result:', err);
          setError(err.message || 'Could not load quest results');
          setLoading(false);
        }
      }
    }

    loadResult(resultId);

    return () => {
      isMounted = false;
    };
  }, [idFromUrl]);

  if (loading) {
    return (
      <div className="w-full max-w-3xl mx-auto self-center flex flex-col items-center justify-center flex-1 py-20">
        <Loader2 className="w-12 h-12 text-[#4F46E5] animate-spin mb-4" />
        <p className="text-[#1E1B4B] font-bold text-lg">{t('results.loading')}</p>
        <p className="text-gray-400 text-sm mt-1">{t('results.retrieving')}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full max-w-3xl mx-auto self-center flex flex-col items-center justify-center flex-1 py-12">
        <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-4xl mb-6 font-black">
          ⚠️
        </div>
        <h2 className="text-3xl font-black text-[#1E1B4B] mb-4 text-center">{t('results.unableToLoad')}</h2>
        <p className="text-[#475569] mb-8 text-center max-w-md text-sm leading-relaxed">
          {error}
        </p>
        <Link 
          href="/quests"
          className="px-8 py-4 bg-[#4F46E5] text-white font-black rounded-2xl hover:bg-[#4338CA] transition-colors shadow-lg shadow-[#4F46E5]/30 flex items-center gap-2"
        >
          ← {t('questRunner.backToQuests')}
        </Link>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="w-full max-w-3xl mx-auto self-center flex flex-col items-center justify-center flex-1 py-12">
        <div className="w-20 h-20 bg-[#E0E7FF] rounded-full flex items-center justify-center text-4xl mb-6">
          🕵️
        </div>
        <h2 className="text-3xl font-black text-[#1E1B4B] mb-4 text-center">{t('results.noResultsFound')}</h2>
        <p className="text-[#475569] mb-8 text-center max-w-md text-sm leading-relaxed">
          {t('results.noResultsDesc')}
        </p>
        <Link 
          href="/quests"
          className="px-8 py-4 bg-[#4F46E5] text-white font-black rounded-2xl hover:bg-[#4338CA] transition-colors shadow-lg shadow-[#4F46E5]/30 flex items-center gap-2"
        >
          ← {t('questRunner.backToQuests')}
        </Link>
      </div>
    );
  }

  const renderAnswer = (q: any, answerData: unknown) => {
    if (answerData === undefined || answerData === null) {
      return <span className="italic text-[#94A3B8]">{t('results.unansweredLabel')}</span>;
    }

    const arr = Array.isArray(answerData) ? answerData : [answerData];
    if (arr.length === 0) {
      return <span className="italic text-[#94A3B8]">{t('results.unansweredLabel')}</span>;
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
              <span className={`px-2 py-0.5 rounded ${robotCount > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>
                {t('results.robotLabel')}: {t('results.sectionsPainted', { count: robotCount, plural: robotCount === 1 ? '' : 's' })}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded ${girlCount > 0 ? 'bg-rose-100 text-rose-800' : 'bg-gray-100 text-gray-500'}`}>
                {t('results.girlLabel')}: {t('results.sectionsPainted', { count: girlCount, plural: girlCount === 1 ? '' : 's' })}
              </span>
              <span className={`px-2 py-0.5 rounded ${dogCount > 0 ? 'bg-rose-100 text-rose-800' : 'bg-gray-100 text-gray-500'}`}>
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
                <span className="text-[#94A3B8] mx-1">→</span>{' '}
                <span className="text-[#475569]">{defParts.join('|')}</span>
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
      <div className="bg-white rounded-[2rem] border-4 border-[#E0E7FF] p-10 flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-48 h-48 bg-[#FCD34D] rounded-full opacity-10"></div>
        
        <div className="flex flex-col gap-2 relative z-10 text-center md:text-left">
          <h2 className="text-4xl font-black text-[#1E1B4B]">{t('results.header')}</h2>
          <p className="text-[#6366F1] font-bold text-lg">{t('results.subtitle')}</p>
        </div>

        <div className="flex items-center gap-6 relative z-10">
          <div className="flex flex-col items-end">
            <div className="text-6xl font-black text-[#1E1B4B]">
              {percentage}%
            </div>
            <div className="text-[#475569] font-bold">
              {result.totalScore} / {result.maxPossibleScore} {t('results.pointsLabel')}
            </div>
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      {result.categoryScores && result.categoryScores.length > 0 && (
        <div className="flex flex-col gap-4">
          <h3 className="text-xl font-black text-[#1E1B4B] uppercase tracking-wider">{t('results.categoryBreakdown')}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.categoryScores.map(cat => {
              const catPercent = cat.maxScore > 0 ? Math.round((cat.score / cat.maxScore) * 100) : 0;
              return (
                <div key={cat.category} className="bg-white p-5 rounded-2xl border-2 border-[#E0E7FF] flex flex-col gap-3">
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-bold text-[#1E1B4B] text-sm leading-tight">{cat.category}</span>
                    <span className="font-black text-[#4F46E5] text-sm">{cat.score}/{cat.maxScore}</span>
                  </div>
                  <div className="w-full h-2 bg-[#F3F4F6] rounded-full overflow-hidden mt-auto">
                    <div 
                      className="h-full bg-[#FCD34D] rounded-full transition-all duration-500" 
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
        <h3 className="text-xl font-black text-[#1E1B4B] uppercase tracking-wider mt-4">{t('results.detailedReview')}</h3>
        
        <div className="flex flex-col gap-6">
          {result.questionResults && result.questionResults.map((q, idx) => {
            const isCorrect = q.correct;
            return (
              <div 
                key={q.id || idx} 
                className={`p-6 md:p-8 rounded-[2rem] border-4 flex flex-col gap-4 ${
                  isCorrect 
                    ? 'bg-[#F0FDF4] border-[#86EFAC]' 
                    : 'bg-[#FEF2F2] border-[#FECACA]'
                }`}
              >
                <div className="flex justify-between items-start gap-4">
                  <div className="flex items-center gap-3">
                    <span className={`flex items-center justify-center w-8 h-8 rounded-full font-black text-sm ${
                      isCorrect ? 'bg-[#22C55E] text-white' : 'bg-[#EF4444] text-white'
                    }`}>
                      {idx + 1}
                    </span>
                    <span className={`font-black uppercase tracking-wider text-sm ${
                      isCorrect ? 'text-[#166534]' : 'text-[#991B1B]'
                    }`}>
                      {isCorrect ? t('results.correctLabel') : t('results.incorrectLabel')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`font-bold text-sm ${
                      isCorrect ? 'text-[#166534]' : 'text-[#991B1B]'
                    }`}>
                      {q.pointsAwarded} / {q.maxPoints} pts
                    </span>

                    <button
                      type="button"
                      id={`result-bookmark-btn-${q.id || idx}`}
                      onClick={() => toggleBookmark(
                        {
                          id: q.id || `q-${idx}`,
                          question_text: q.questionText,
                          question_type: q.questionType,
                          category: q.category,
                          difficulty: q.difficulty,
                          points: q.maxPoints,
                          explanation: q.explanation
                        },
                        result.levelId || 'quest',
                        result.testTitle || 'Quest'
                      )}
                      className={`p-1.5 rounded-lg border transition-all flex items-center gap-1 text-xs font-bold cursor-pointer ${
                        isBookmarked(q.id || `q-${idx}`)
                          ? 'bg-amber-100 text-amber-900 border-amber-300 shadow-2xs'
                          : 'bg-white/80 text-slate-500 border-slate-200 hover:border-amber-300 hover:text-amber-700'
                      }`}
                      title={isBookmarked(q.id || `q-${idx}`) ? t('gamification.unbookmarkTooltip') : t('gamification.bookmarkTooltip')}
                    >
                      {isBookmarked(q.id || `q-${idx}`) ? (
                        <BookmarkCheck className="w-3.5 h-3.5 fill-amber-500 text-amber-700" />
                      ) : (
                        <Bookmark className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <h4 className="text-lg font-bold text-[#1E1B4B] mt-2 mb-2 whitespace-pre-wrap">
                  {q.questionText}
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                  <div className={`p-4 rounded-xl border-2 ${
                    isCorrect ? 'bg-white border-[#BBF7D0]' : 'bg-white border-[#FECACA]'
                  }`}>
                    <div className="text-[10px] font-bold uppercase tracking-wider mb-2 text-[#475569]">{t('results.yourAnswer')}</div>
                    <div className="font-medium text-sm text-[#1E1B4B]">
                      {renderAnswer(q, q.submittedAnswer)}
                    </div>
                  </div>
                  
                  {!isCorrect && (
                    <div className="p-4 rounded-xl border-2 bg-white border-[#BBF7D0]">
                      <div className="text-[10px] font-bold uppercase tracking-wider mb-2 text-[#475569]">{t('results.correctAnswer')}</div>
                      <div className="font-medium text-sm text-[#1E1B4B]">
                        {renderAnswer(q, q.correctAnswer)}
                      </div>
                    </div>
                  )}
                </div>

                {q.explanation && (
                  <div className="mt-4 p-4 bg-white/60 rounded-xl">
                    <div className="text-[10px] font-bold uppercase tracking-wider mb-2 text-[#475569]">{t('results.explanation')}</div>
                    <p className="text-sm font-medium text-[#475569] leading-relaxed whitespace-pre-wrap">
                      {q.explanation}
                    </p>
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
          className="px-8 py-4 bg-[#4F46E5] text-white font-black rounded-2xl hover:bg-[#4338CA] transition-colors shadow-lg shadow-[#4F46E5]/30 flex items-center gap-2"
        >
          {t('results.exploreMore')} <span className="text-xl">⚡</span>
        </Link>
        <Link 
          href="/"
          className="px-8 py-4 bg-white text-[#4F46E5] border-2 border-[#E0E7FF] font-black rounded-2xl hover:bg-slate-50 transition-colors flex items-center gap-2"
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
          <Loader2 className="w-12 h-12 text-[#4F46E5] animate-spin mb-4" />
          <p className="text-[#1E1B4B] font-bold text-lg">Loading quest results...</p>
        </div>
      }
    >
      <ResultsContent />
    </Suspense>
  );
}
