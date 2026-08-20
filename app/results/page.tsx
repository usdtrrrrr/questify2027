'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { GradeResult } from '@/lib/grading';

export default function ResultsPage() {
  const [result, setResult] = useState<GradeResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = sessionStorage.getItem('questResult');
    if (stored) {
      try {
        setResult(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to parse quest result', e);
      }
    }
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="w-full max-w-5xl mx-auto self-center flex items-center justify-center flex-1">
        <div className="text-[#4F46E5] font-black animate-pulse text-xl">LOADING RESULTS...</div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="w-full max-w-3xl mx-auto self-center flex flex-col items-center justify-center flex-1 py-12">
        <div className="w-20 h-20 bg-[#E0E7FF] rounded-full flex items-center justify-center text-4xl mb-6">
          🕵️
        </div>
        <h2 className="text-3xl font-black text-[#1E1B4B] mb-4 text-center">No Results Found</h2>
        <p className="text-[#475569] mb-8 text-center max-w-md">
          We couldn't find any recent quest results. You may have navigated here directly, or your session expired.
        </p>
        <Link 
          href="/"
          className="px-8 py-4 bg-[#4F46E5] text-white font-black rounded-2xl hover:bg-[#4338CA] transition-colors shadow-lg shadow-[#4F46E5]/30 flex items-center gap-2"
        >
          ← BACK TO DASHBOARD
        </Link>
      </div>
    );
  }

  const percentage = result.maxPossibleScore > 0 
    ? Math.round((result.totalScore / result.maxPossibleScore) * 100) 
    : 0;

  return (
    <div className="w-full max-w-5xl mx-auto self-center flex flex-col gap-10">
      
      {/* Header / Top Score */}
      <div className="bg-white rounded-[2rem] border-4 border-[#E0E7FF] p-10 flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-48 h-48 bg-[#FCD34D] rounded-full opacity-10"></div>
        
        <div className="flex flex-col gap-2 relative z-10 text-center md:text-left">
          <h2 className="text-4xl font-black text-[#1E1B4B]">Quest Completed!</h2>
          <p className="text-[#6366F1] font-bold text-lg">Here is how you performed.</p>
        </div>

        <div className="flex items-center gap-6 relative z-10">
          <div className="flex flex-col items-end">
            <div className="text-6xl font-black text-[#1E1B4B]">
              {percentage}%
            </div>
            <div className="text-[#475569] font-bold">
              {result.totalScore} / {result.maxPossibleScore} Points
            </div>
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="flex flex-col gap-4">
        <h3 className="text-xl font-black text-[#1E1B4B] uppercase tracking-wider">Category Breakdown</h3>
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
                    className="h-full bg-[#FCD34D] rounded-full" 
                    style={{ width: `${catPercent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Question Review */}
      <div className="flex flex-col gap-6">
        <h3 className="text-xl font-black text-[#1E1B4B] uppercase tracking-wider mt-4">Detailed Review</h3>
        
        <div className="flex flex-col gap-6">
          {result.questionResults.map((q, idx) => {
            const isCorrect = q.correct;
            return (
              <div 
                key={q.id} 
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
                      {isCorrect ? 'CORRECT' : 'INCORRECT'}
                    </span>
                  </div>
                  <span className={`font-bold text-sm ${
                    isCorrect ? 'text-[#166534]' : 'text-[#991B1B]'
                  }`}>
                    {q.pointsAwarded} / {q.maxPoints} pts
                  </span>
                </div>

                <h4 className="text-lg font-bold text-[#1E1B4B] mt-2 mb-2 whitespace-pre-wrap">
                  {q.questionText}
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                  <div className={`p-4 rounded-xl border-2 ${
                    isCorrect ? 'bg-white border-[#BBF7D0]' : 'bg-white border-[#FECACA]'
                  }`}>
                    <div className="text-[10px] font-bold uppercase tracking-wider mb-2 text-[#475569]">Your Answer</div>
                    <div className="font-medium text-sm text-[#1E1B4B]">
                      {q.submittedAnswer ? (
                        <ul className="list-disc list-inside space-y-2">
                          {(Array.isArray(q.submittedAnswer) ? q.submittedAnswer : [q.submittedAnswer]).map((a, i) => {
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
                      ) : (
                        <span className="italic text-[#94A3B8]">No answer provided</span>
                      )}
                    </div>
                  </div>
                  
                  {!isCorrect && (
                    <div className="p-4 rounded-xl border-2 bg-white border-[#BBF7D0]">
                      <div className="text-[10px] font-bold uppercase tracking-wider mb-2 text-[#475569]">Correct Answer</div>
                      <div className="font-medium text-sm text-[#1E1B4B]">
                        <ul className="list-disc list-inside space-y-2">
                          {(Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer]).map((a, i) => {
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
                      </div>
                    </div>
                  )}
                </div>

                {q.explanation && (
                  <div className="mt-4 p-4 bg-white/60 rounded-xl">
                    <div className="text-[10px] font-bold uppercase tracking-wider mb-2 text-[#475569]">Explanation</div>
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

      <div className="flex justify-center mt-8 mb-12">
        <Link 
          href="/"
          className="px-10 py-5 bg-[#4F46E5] text-white font-black rounded-2xl hover:bg-[#4338CA] transition-colors shadow-lg shadow-[#4F46E5]/30 flex items-center gap-2"
        >
          RETURN TO DASHBOARD <span className="text-xl">🏠</span>
        </Link>
      </div>

    </div>
  );
}
