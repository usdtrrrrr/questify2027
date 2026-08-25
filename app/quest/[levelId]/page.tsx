'use client';

import { useState, useEffect, use, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Question } from '@/lib/types';
import { getLevelQuestions } from './actions';
import { AnswerInput } from '@/components/AnswerInput';

export default function QuestLevelPage({ params }: { params: Promise<{ levelId: string }> }) {
  const { levelId } = use(params);
  const router = useRouter();
  
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    getLevelQuestions(levelId)
      .then((data) => {
        setQuestions(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setAccessError(err.message || 'Access Restricted');
        setLoading(false);
      });
  }, [levelId]);

  const handleAnswerChange = (val: unknown) => {
    const currentQ = questions[currentIndex];
    if (currentQ) {
      setAnswers(prev => ({ ...prev, [currentQ.id]: val }));
    }
  };

  const handleNext = useCallback(() => {
    setCurrentIndex(prev => prev < questions.length - 1 ? prev + 1 : prev);
  }, [questions.length]);

  const handlePrev = useCallback(() => {
    setCurrentIndex(prev => prev > 0 ? prev - 1 : prev);
  }, []);

  const handleSubmit = useCallback(async () => {
    setShowModal(false);
    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await fetch('/api/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ levelId, answers })
      });
      
      if (!response.ok) {
        throw new Error('Failed to submit quest. Please try again.');
      }
      
      const resultData = await response.json();
      const resultId = resultData._id || resultData.resultId;
      if (resultId) {
        sessionStorage.setItem('questResultId', resultId);
        router.push(`/results?id=${resultId}`);
      } else {
        router.push('/results');
      }
    } catch (e: any) {
      console.error(e);
      setSubmitError(e.message || 'An error occurred.');
      setSubmitting(false);
    }
  }, [levelId, answers, router]);

  const requestSubmit = useCallback(() => {
    setShowModal(true);
  }, []);

  useEffect(() => {
    if (loading || questions.length === 0 || showModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Guard against interfering with normal typing/interaction
      if (document.activeElement) {
        const tag = document.activeElement.tagName.toLowerCase();
        const isInput = tag === 'input' || tag === 'textarea' || tag === 'select';
        const isContentEditable = (document.activeElement as HTMLElement).isContentEditable;
        
        if (isInput || isContentEditable) {
          return;
        }
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        if (currentIndex === questions.length - 1) {
          if (!submitting) requestSubmit();
        } else {
          handleNext();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, questions.length, loading, submitting, showModal, handlePrev, handleNext, requestSubmit]);

  if (loading) {
    return (
      <div className="w-full max-w-3xl mx-auto self-center flex items-center justify-center flex-1">
        <div className="text-[#4F46E5] font-black animate-pulse text-xl">INITIALIZING QUEST...</div>
      </div>
    );
  }

  if (accessError) {
    return (
      <div className="w-full max-w-3xl mx-auto self-center flex flex-col items-center justify-center flex-1 my-auto">
        <div className="p-10 text-center bg-white rounded-[2rem] border-4 border-red-200 shadow-xl max-w-md w-full">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl font-black">
            🔒
          </div>
          <h2 className="text-2xl font-black text-[#1E1B4B] mb-2">Access Restricted</h2>
          <p className="text-gray-600 mb-6 text-sm">
            {accessError.includes('Access Restricted')
              ? 'This test is restricted to specific user accounts. You do not currently have permission to access it.'
              : accessError}
          </p>
          <Link
            href="/quests"
            className="inline-flex px-6 py-3 bg-[#4F46E5] text-white font-bold rounded-xl hover:bg-[#4338CA] transition-colors"
          >
            ← Back to Quests
          </Link>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="w-full max-w-3xl mx-auto self-center flex flex-col">
        <div className="p-8 text-center bg-white rounded-[2rem] border-4 border-[#E0E7FF]">
          <p className="text-[#475569] font-medium">No questions found for this level.</p>
        </div>
        <Link href="/quests" className="mt-8 self-center px-6 py-3 bg-[#E0E7FF] text-[#4F46E5] font-bold rounded-xl hover:bg-[#C7D2FE] transition-colors">
          ← BACK TO QUESTS
        </Link>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const isLast = currentIndex === questions.length - 1;
  const progressPercent = ((currentIndex + 1) / questions.length) * 100;

  const isAnswered = (qId: string) => {
    const val = answers[qId];
    if (val === undefined || val === null) return false;
    if (typeof val === 'string' && val.trim() === '') return false;
    if (Array.isArray(val) && val.length === 0) return false;
    return true;
  };

  const unansweredIndices = questions
    .map((q, idx) => ({ idx, answered: isAnswered(q.id) }))
    .filter(item => !item.answered)
    .map(item => item.idx);
  
  const answeredCount = questions.length - unansweredIndices.length;

  return (
    <div className="w-full max-w-3xl mx-auto self-center flex flex-col relative">
      <header className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <Link href="/quests" className="text-xs font-bold text-[#6366F1] hover:text-[#4F46E5] transition-colors flex items-center gap-1">
            ← EXIT QUEST
          </Link>
          <div className="text-xs font-bold text-[#A5B4FC] uppercase tracking-wider">
            LEVEL: {levelId}
          </div>
        </div>
        
        <div className="flex items-end justify-between mb-3">
          <h2 className="text-2xl font-black text-[#1E1B4B]">
            Question {currentIndex + 1} <span className="text-[#A5B4FC] text-lg font-bold">/ {questions.length}</span>
          </h2>
          {currentQ.category && (
            <span className="px-3 py-1 bg-[#E0E7FF] text-[#4F46E5] text-[10px] font-bold rounded-full uppercase tracking-tighter">
              {currentQ.category}
            </span>
          )}
        </div>
        
        {/* Progress Bar */}
        <div className="w-full h-2 bg-[#E0E7FF] rounded-full overflow-hidden">
          <div 
            className="h-full bg-[#4F46E5] transition-all duration-300 ease-out" 
            style={{ width: `${progressPercent}%` }} 
          />
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        <div className="bg-white p-8 md:p-10 rounded-[2rem] border-4 border-[#E0E7FF] flex flex-col shadow-sm">
          <h3 className="text-2xl font-black text-[#1E1B4B] mb-8 whitespace-pre-wrap leading-tight">
            {currentQ.question_text}
          </h3>
          
          {currentQ.image_url && currentQ.question_type !== 'hotspot' && (
            <div className="mb-8 rounded-xl overflow-hidden border-2 border-[#E0E7FF] bg-[#F9FAFB] flex justify-center p-2">
              <img 
                src={currentQ.image_url} 
                alt="Question visual reference" 
                className="max-h-64 object-contain rounded-lg"
              />
            </div>
          )}

          <div className="mt-auto">
            <AnswerInput 
              question={currentQ} 
              value={answers[currentQ.id]} 
              onChange={handleAnswerChange} 
            />
          </div>
        </div>
      </main>

      {/* Spacer so content doesn't get hidden under the fixed bar */}
      <div className="h-32 shrink-0"></div>

      <div className="fixed bottom-0 inset-x-0 bg-[#F8FAFC]/80 backdrop-blur-lg border-t-2 border-[#E0E7FF] p-4 sm:p-6 z-50 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.05)]">
        <div className="w-full max-w-3xl mx-auto flex items-center justify-between">
          <button
            onClick={handlePrev}
            disabled={currentIndex === 0}
            className={`px-6 py-4 font-black rounded-2xl transition-all ${
              currentIndex === 0 
                ? 'text-[#A5B4FC] bg-transparent cursor-not-allowed opacity-50' 
                : 'text-[#4F46E5] bg-[#E0E7FF] hover:bg-[#C7D2FE]'
            }`}
          >
            ← PREVIOUS
          </button>
          
          {isLast ? (
            <div className="flex flex-col items-end gap-2">
              {submitError && <span className="text-red-500 font-bold text-sm bg-red-50 px-3 py-1 rounded-lg absolute -top-10">{submitError}</span>}
              <button
                onClick={requestSubmit}
                disabled={submitting}
                className="px-8 py-4 bg-[#FCD34D] text-[#1E1B4B] font-black rounded-2xl hover:bg-[#FBBF24] transition-colors shadow-lg flex items-center gap-2"
              >
                {submitting ? 'SUBMITTING...' : 'SUBMIT QUEST'} <span className="text-xl">⚡</span>
              </button>
            </div>
          ) : (
            <button
              onClick={handleNext}
              className="px-8 py-4 bg-[#4F46E5] text-white font-black rounded-2xl hover:bg-[#4338CA] transition-colors shadow-lg shadow-[#4F46E5]/30 flex items-center gap-2"
            >
              NEXT <span className="text-xl">→</span>
            </button>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#1E1B4B]/40 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] w-full max-w-lg shadow-2xl border-4 border-[#E0E7FF] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-8 pb-6 text-center border-b border-[#E0E7FF]/50 bg-[#F9FAFB]">
              <div className="w-16 h-16 bg-[#EEF2FF] rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl">
                🏁
              </div>
              <h2 className="text-2xl font-black text-[#1E1B4B] mb-2">Ready to Submit?</h2>
              <p className="text-[#6366F1] font-medium text-sm">
                You have answered <span className="font-bold text-[#4F46E5]">{answeredCount}</span> out of <span className="font-bold text-[#4F46E5]">{questions.length}</span> questions.
              </p>
            </div>

            {unansweredIndices.length > 0 && (
              <div className="p-6 bg-white overflow-y-auto max-h-48">
                <p className="text-sm font-bold text-[#475569] mb-3">Unanswered Questions:</p>
                <div className="flex flex-wrap gap-2">
                  {unansweredIndices.map(idx => (
                    <button
                      key={idx}
                      onClick={() => {
                        setCurrentIndex(idx);
                        setShowModal(false);
                      }}
                      className="w-10 h-10 rounded-xl bg-[#FEF2F2] text-[#EF4444] font-bold border-2 border-[#FECACA] hover:bg-[#FECACA] hover:text-[#B91C1C] transition-colors flex items-center justify-center"
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="p-6 bg-[#F9FAFB] border-t border-[#E0E7FF]/50 flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-6 py-4 font-bold text-[#4F46E5] bg-[#E0E7FF] rounded-xl hover:bg-[#C7D2FE] transition-colors"
              >
                {unansweredIndices.length > 0 ? 'Review Unanswered' : 'Cancel'}
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 px-6 py-4 font-black text-[#1E1B4B] bg-[#FCD34D] rounded-xl hover:bg-[#FBBF24] transition-colors shadow-lg flex items-center justify-center gap-2"
              >
                {submitting ? 'Submitting...' : 'Submit Anyway'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
