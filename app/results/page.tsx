'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { adminClientCache } from '@/lib/cache/adminClientCache';
import { 
  ExtendedGradeResult,
  ResultsHeader,
  CategoryBreakdownSection,
  QuestionReviewSection,
  ResultsActionButtons,
  ResultsStatusState,
  ResultsSuspenseFallback,
  CommonResultHeader
} from '@/components/results';

function ResultsContent() {
  const searchParams = useSearchParams();
  const idFromUrl = searchParams.get('id');

  const getInitialTargetId = () => {
    if (idFromUrl) return idFromUrl;
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('questResultId');
    }
    return null;
  };

  const initialTargetId = getInitialTargetId();
  const cacheKey = initialTargetId ? `result:${initialTargetId}` : '';
  const cachedInitial = cacheKey ? adminClientCache.getData<ExtendedGradeResult>(cacheKey) : null;

  const [result, setResult] = useState<ExtendedGradeResult | null>(() => cachedInitial || null);
  const [loading, setLoading] = useState<boolean>(() => !cachedInitial && (!cacheKey || !adminClientCache.has(cacheKey)));
  const [error, setError] = useState<string | null>(null);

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

    const currentKey = `result:${resultId}`;
    const cached = adminClientCache.getData<ExtendedGradeResult>(currentKey);
    if (cached) {
      Promise.resolve().then(() => {
        if (isMounted) {
          setResult(cached);
          setLoading(false);
        }
      });
    }

    async function loadResult(targetId: string) {
      try {
        const res = await fetch(`/api/results/${encodeURIComponent(targetId)}`);
        const data = await res.json();
        if (!isMounted) return;

        if (res.ok) {
          adminClientCache.set(`result:${targetId}`, data);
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

  if (loading) {
    return <ResultsStatusState type="loading" />;
  }

  if (error || !result) {
    return <ResultsStatusState type="error" errorMessage={error} />;
  }

  return (
    <div className="w-full max-w-5xl mx-auto self-center flex flex-col gap-6 py-6 px-4 sm:px-6" id="results-page-container">
      <CommonResultHeader 
        testTitle={result.testTitle || result.testId || 'Assessment'}
        userName={result.userName}
        startedAt={result.startedAt}
        completedAt={result.submittedAt}
        durationSeconds={result.totalTimeSeconds || 0}
        mode="test"
        variant="light"
      />

      <ResultsHeader 
        totalScore={result.totalScore} 
        maxPossibleScore={result.maxPossibleScore} 
        testId={result.testId}
        questionResults={result.questionResults}
      />

      <CategoryBreakdownSection 
        categoryScores={result.categoryScores} 
      />

      <QuestionReviewSection 
        questionResults={result.questionResults} 
      />

      <ResultsActionButtons 
        testId={result.testId}
      />
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<ResultsSuspenseFallback />}>
      <ResultsContent />
    </Suspense>
  );
}
