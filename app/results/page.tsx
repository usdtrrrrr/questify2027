'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  ExtendedGradeResult,
  ResultsHeader,
  CategoryBreakdownSection,
  QuestionReviewSection,
  ResultsActionButtons,
  ResultsStatusState,
  ResultsSuspenseFallback
} from '@/components/results';

function ResultsContent() {
  const searchParams = useSearchParams();
  const idFromUrl = searchParams.get('id');
  const [result, setResult] = useState<ExtendedGradeResult | null>(null);
  const [loading, setLoading] = useState(true);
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

  if (loading) {
    return <ResultsStatusState type="loading" />;
  }

  if (error || !result) {
    return <ResultsStatusState type="error" errorMessage={error} />;
  }

  return (
    <div className="w-full max-w-5xl mx-auto self-center flex flex-col gap-8 py-6 px-4 sm:px-6" id="results-page-container">
      <ResultsHeader 
        totalScore={result.totalScore} 
        maxPossibleScore={result.maxPossibleScore} 
        testId={result.testId || result.levelId}
        levelId={result.levelId}
        questionResults={result.questionResults}
      />

      <CategoryBreakdownSection 
        categoryScores={result.categoryScores} 
      />

      <QuestionReviewSection 
        questionResults={result.questionResults} 
      />

      <ResultsActionButtons 
        testId={result.testId || result.levelId}
        levelId={result.levelId}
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
