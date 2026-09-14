'use client';

import Link from 'next/link';
import { Loader2 } from 'lucide-react';

interface ResultsStatusStateProps {
  type: 'loading' | 'error';
  errorMessage?: string | null;
}

export function ResultsStatusState({ type, errorMessage }: ResultsStatusStateProps) {
  if (type === 'loading') {
    return (
      <div 
        id="results-loading-state" 
        className="flex-1 flex flex-col items-center justify-center min-h-[50vh] py-20"
      >
        <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-6" />
        <h2 className="text-2xl font-black text-ink animate-pulse">Loading Results...</h2>
      </div>
    );
  }

  return (
    <div 
      id="results-error-state" 
      className="flex-1 flex flex-col items-center justify-center min-h-[50vh] text-center px-6 py-20"
    >
      <h2 className="text-3xl font-black text-ink mb-4">Results Not Found</h2>
      <p className="text-slate-500 text-lg max-w-md mb-8">
        {errorMessage || 'Could not load your quest results.'}
      </p>
      <Link 
        href="/quests" 
        id="return-to-quests-fallback-btn"
        className="px-8 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
      >
        Return to Quests
      </Link>
    </div>
  );
}

export function ResultsSuspenseFallback() {
  return (
    <div 
      id="results-suspense-fallback"
      className="w-full max-w-3xl mx-auto self-center flex flex-col items-center justify-center flex-1 py-20"
    >
      <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
      <p className="text-ink font-bold text-lg">Loading quest results...</p>
    </div>
  );
}
