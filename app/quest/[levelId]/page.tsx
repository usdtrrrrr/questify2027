'use client';

import { useState, useEffect, useRef, use, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Question } from '@/lib/types';
import { getQuestData } from './actions';
import { AnswerInput } from '@/components/AnswerInput';
import { 
  BookOpen, 
  Award, 
  Sparkles, 
  CheckCircle2, 
  XCircle, 
  Lightbulb, 
  RotateCcw, 
  ArrowRight,
  Compass,
  Check
} from 'lucide-react';

interface SingleQuestionEvaluation {
  correct: boolean;
  correctAnswer: unknown;
  explanation: string;
}

/**
 * Fisher-Yates shuffle algorithm for client-side question randomization in test mode
 */
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function QuestLevelPage({ params }: { params: Promise<{ levelId: string }> }) {
  const { levelId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryAttemptId = searchParams.get('attemptId');
  
  const rawQuestionsRef = useRef<Question[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [testTitle, setTestTitle] = useState<string>('');
  const [allowedModes, setAllowedModes] = useState<string[]>(['test']);
  const [activeMode, setActiveMode] = useState<'train' | 'test' | null>(null);
  const [currentAttemptId, setCurrentAttemptId] = useState<string | null>(queryAttemptId);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showModePicker, setShowModePicker] = useState(false);

  // Train Mode specific states
  const [evaluations, setEvaluations] = useState<Record<string, SingleQuestionEvaluation>>({});
  const [isCheckingSingle, setIsCheckingSingle] = useState(false);
  const [trainFinished, setTrainFinished] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function initQuest() {
      setLoading(true);
      try {
        if (queryAttemptId) {
          // Attempt ID is present in URL: fetch server-recorded attempt
          const data = await getQuestData(levelId, queryAttemptId);
          if (!isMounted) return;

          rawQuestionsRef.current = data.questions;
          setTestTitle(data.testTitle);
          setAllowedModes(data.allowedModes);

          const serverMode = data.attempt?.mode || 'test';
          setActiveMode(serverMode);
          setCurrentAttemptId(data.attempt?.id || queryAttemptId);
          setShowModePicker(false);

          if (serverMode === 'train') {
            setQuestions([...data.questions]);
          } else {
            setQuestions(shuffleArray(data.questions));
          }
          setLoading(false);
        } else {
          // No attempt ID in URL: fetch metadata
          const data = await getQuestData(levelId);
          if (!isMounted) return;

          rawQuestionsRef.current = data.questions;
          setTestTitle(data.testTitle);
          const modes = (Array.isArray(data.allowedModes) && data.allowedModes.length > 0)
            ? data.allowedModes
            : ['test'];
          setAllowedModes(modes);

          if (modes.length === 1) {
            // Exactly 1 mode: auto-start attempt on server
            const targetMode = modes[0] === 'train' ? 'train' : 'test';
            const res = await fetch('/api/quest/start', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ levelId, mode: targetMode })
            });
            const startData = await res.json();
            if (!res.ok || !startData.success) {
              throw new Error(startData.error || 'Failed to start quest');
            }

            if (!isMounted) return;
            setActiveMode(targetMode);
            setCurrentAttemptId(startData.attemptId);
            setShowModePicker(false);
            if (targetMode === 'train') {
              setQuestions([...data.questions]);
            } else {
              setQuestions(shuffleArray(data.questions));
            }
            router.replace(`/quest/${encodeURIComponent(levelId)}?attemptId=${startData.attemptId}`);
            setLoading(false);
          } else {
            // Dual-mode test: show mode picker
            setShowModePicker(true);
            setLoading(false);
          }
        }
      } catch (err: any) {
        if (!isMounted) return;
        console.error('Error initializing quest:', err);
        setAccessError(err.message || 'Access Restricted');
        setLoading(false);
      }
    }

    initQuest();

    return () => {
      isMounted = false;
    };
  }, [levelId, queryAttemptId, router]);

  const handleSelectMode = async (mode: 'train' | 'test') => {
    try {
      setLoading(true);
      const res = await fetch('/api/quest/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ levelId, mode })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to start quest attempt');
      }

      setActiveMode(mode);
      setCurrentAttemptId(data.attemptId);
      setShowModePicker(false);
      const sourceQuestions = rawQuestionsRef.current.length > 0 ? rawQuestionsRef.current : questions;
      if (mode === 'test') {
        setQuestions(shuffleArray(sourceQuestions));
      } else {
        setQuestions([...sourceQuestions]);
      }
      router.replace(`/quest/${encodeURIComponent(levelId)}?attemptId=${data.attemptId}`);
      setLoading(false);
    } catch (err: any) {
      console.error('Error selecting mode:', err);
      alert(err.message || 'Could not start quest attempt');
      setLoading(false);
    }
  };

  const handleAnswerChange = (val: unknown) => {
    const currentQ = questions[currentIndex];
    if (currentQ) {
      setAnswers(prev => ({ ...prev, [currentQ.id]: val }));
    }
  };

  const isAnswered = (qId: string) => {
    const val = answers[qId];
    if (val === undefined || val === null) return false;
    if (typeof val === 'string' && val.trim() === '') return false;
    if (Array.isArray(val) && val.length === 0) return false;
    return true;
  };

  const handleCheckAnswer = useCallback(async () => {
    const currentQ = questions[currentIndex];
    if (!currentQ || isCheckingSingle || !currentAttemptId) return;

    setIsCheckingSingle(true);
    try {
      const response = await fetch('/api/grade/question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attemptId: currentAttemptId,
          levelId,
          questionId: currentQ.id,
          answer: answers[currentQ.id]
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setEvaluations(prev => ({
          ...prev,
          [currentQ.id]: {
            correct: !!data.correct,
            correctAnswer: data.correctAnswer,
            explanation: data.explanation || ''
          }
        }));
      } else {
        console.error('Failed to grade single question:', data.error);
      }
    } catch (err) {
      console.error('Error during single question check:', err);
    } finally {
      setIsCheckingSingle(false);
    }
  }, [currentIndex, isCheckingSingle, questions, levelId, answers, currentAttemptId]);

  const handleNext = useCallback(() => {
    if (activeMode === 'train') {
      const currentQ = questions[currentIndex];
      const currentEval = currentQ ? evaluations[currentQ.id] : null;

      // If not yet evaluated in train mode, check it first
      if (!currentEval) {
        handleCheckAnswer();
        return;
      }
      // If already evaluated and at the end of practice, finish
      if (currentIndex === questions.length - 1) {
        setTrainFinished(true);
        return;
      }
    }

    setCurrentIndex(prev => prev < questions.length - 1 ? prev + 1 : prev);
  }, [activeMode, currentIndex, evaluations, handleCheckAnswer, questions]);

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
        body: JSON.stringify({
          levelId,
          answers,
          attemptId: currentAttemptId
        })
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
  }, [levelId, answers, currentAttemptId, router]);

  const requestSubmit = useCallback(() => {
    setShowModal(true);
  }, []);

  const handleRestartPractice = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/quest/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ levelId, mode: 'train' })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to start new practice attempt');
      }

      setAnswers({});
      setEvaluations({});
      setCurrentIndex(0);
      setTrainFinished(false);
      setCurrentAttemptId(data.attemptId);
      setActiveMode('train');
      if (rawQuestionsRef.current.length > 0) {
        setQuestions([...rawQuestionsRef.current]);
      }
      router.replace(`/quest/${encodeURIComponent(levelId)}?attemptId=${data.attemptId}`);
    } catch (err: any) {
      console.error('Error restarting practice:', err);
      alert(err.message || 'Could not restart practice.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartGradedTestFromTrain = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/quest/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ levelId, mode: 'test' })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to start graded test attempt');
      }

      setAnswers({});
      setEvaluations({});
      setCurrentIndex(0);
      setTrainFinished(false);
      setCurrentAttemptId(data.attemptId);
      setActiveMode('test');
      if (rawQuestionsRef.current.length > 0) {
        setQuestions(shuffleArray(rawQuestionsRef.current));
      }
      router.replace(`/quest/${encodeURIComponent(levelId)}?attemptId=${data.attemptId}`);
    } catch (err: any) {
      console.error('Error starting graded test:', err);
      alert(err.message || 'Could not start graded test.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (loading || questions.length === 0 || showModal || showModePicker || trainFinished) return;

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
        if (activeMode === 'train') {
          handleNext();
        } else {
          if (currentIndex === questions.length - 1) {
            if (!submitting) requestSubmit();
          } else {
            handleNext();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, questions.length, loading, submitting, showModal, showModePicker, trainFinished, activeMode, handlePrev, handleNext, requestSubmit]);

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

  // If in picker state (visited directly with multiple modes and no query mode)
  if (showModePicker && allowedModes.length > 1) {
    return (
      <div className="w-full max-w-2xl mx-auto self-center flex flex-col my-auto py-8">
        <div className="bg-white rounded-3xl p-8 shadow-xl border-2 border-indigo-100 flex flex-col">
          <div className="mb-6">
            <Link href="/quests" className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors inline-flex items-center gap-1 mb-4">
              ← BACK TO QUESTS
            </Link>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 border border-indigo-200/80 rounded-full text-indigo-700 text-xs font-bold uppercase tracking-wider mb-2.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Mode Selection
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {testTitle || levelId}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Select which mode you would like to run for this quest.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {allowedModes.includes('train') && (
              <button
                type="button"
                id="pick-train-mode-card"
                onClick={() => handleSelectMode('train')}
                className="group p-6 rounded-2xl border-2 border-indigo-100 hover:border-indigo-500 hover:bg-indigo-50/30 text-left transition-all hover:shadow-md cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-black text-slate-900 group-hover:text-indigo-600 transition-colors mb-1">
                    Train Mode
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Fixed question order with instant feedback and explanations after each question.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-bold text-indigo-600">
                  Start Training →
                </div>
              </button>
            )}

            {allowedModes.includes('test') && (
              <button
                type="button"
                id="pick-test-mode-card"
                onClick={() => handleSelectMode('test')}
                className="group p-6 rounded-2xl border-2 border-amber-100 hover:border-amber-500 hover:bg-amber-50/30 text-left transition-all hover:shadow-md cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                    <Award className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-black text-slate-900 group-hover:text-amber-600 transition-colors mb-1">
                    Test Mode
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Shuffled question order with formal results, scoring, and analysis at the end.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-bold text-amber-700">
                  Start Test →
                </div>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Train Mode Lightweight Summary Screen
  if (activeMode === 'train' && trainFinished) {
    const evalValues = Object.values(evaluations);
    const correctCount = evalValues.filter(e => e.correct).length;
    const answeredCount = evalValues.length;
    const totalCount = questions.length;
    const percentage = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

    return (
      <div className="w-full max-w-3xl mx-auto self-center flex flex-col py-6 pb-16" id="train-summary-view">
        {/* Header */}
        <div className="bg-white rounded-3xl p-8 border-2 border-indigo-100 shadow-md mb-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <Link 
              href="/quests" 
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors inline-flex items-center gap-1"
            >
              ← BACK TO QUESTS
            </Link>
            <span className="px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-full uppercase tracking-wider border border-indigo-200/80">
              Practice Completed
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-2">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Practice Session Summary
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {testTitle || levelId} • Instant Feedback Results
              </p>
            </div>

            <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div className="text-center">
                <div className="text-2xl font-black text-indigo-600" id="train-score-display">
                  {correctCount} / {totalCount}
                </div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Correct ({percentage}%)
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-slate-100 flex flex-wrap items-center gap-3">
            <button
              onClick={handleRestartPractice}
              id="train-restart-btn"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Practice Again
            </button>
            <button
              onClick={handleStartGradedTestFromTrain}
              id="train-switch-to-test-btn"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-sm transition-colors cursor-pointer"
            >
              <Award className="w-4 h-4" /> Take Graded Test
            </button>
          </div>
        </div>

        {/* Question Review List */}
        <div className="space-y-4" id="train-summary-questions-list">
          <h2 className="text-sm font-black text-slate-700 uppercase tracking-wider px-1">
            Question Review ({answeredCount} answered)
          </h2>

          {questions.map((q, idx) => {
            const ev = evaluations[q.id];
            const isCorrect = ev?.correct;

            return (
              <div 
                key={q.id || idx}
                id={`train-summary-item-${q.id}`}
                className="bg-white rounded-2xl p-6 border-2 border-slate-100 shadow-sm flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-bold text-slate-500 uppercase">
                      {q.category || 'General'}
                    </span>
                  </div>

                  {ev ? (
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 ${
                      isCorrect 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}>
                      {isCorrect ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                      {isCorrect ? 'Correct' : 'Needs Practice'}
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-500 text-xs font-medium rounded-full">
                      Skipped
                    </span>
                  )}
                </div>

                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {q.question_text}
                </h3>

                {ev && ev.explanation && (
                  <div className="mt-2 bg-slate-50 border border-slate-200/70 p-3.5 rounded-xl text-xs text-slate-700 leading-relaxed">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5 mb-1 text-[11px]">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500" /> Explanation
                    </div>
                    <p className="whitespace-pre-line text-slate-600">{ev.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const isLast = currentIndex === questions.length - 1;
  const progressPercent = ((currentIndex + 1) / questions.length) * 100;
  const currentEval = currentQ ? evaluations[currentQ.id] : null;
  const hasAnsweredCurrent = currentQ ? isAnswered(currentQ.id) : false;

  const unansweredIndices = questions
    .map((q, idx) => ({ idx, answered: isAnswered(q.id) }))
    .filter(item => !item.answered)
    .map(item => item.idx);
  
  const answeredCount = questions.length - unansweredIndices.length;

  return (
    <div className="w-full max-w-3xl mx-auto self-center flex flex-col relative" id="quest-runner-container">
      <header className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <Link href="/quests" className="text-xs font-bold text-[#6366F1] hover:text-[#4F46E5] transition-colors flex items-center gap-1" id="exit-quest-btn">
            ← EXIT QUEST
          </Link>
          <div className="flex items-center gap-2">
            {activeMode === 'train' ? (
              <span className="px-2.5 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1" id="train-mode-pill">
                <BookOpen className="w-3 h-3" /> Train Mode
              </span>
            ) : (
              <span className="px-2.5 py-0.5 bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1" id="test-mode-pill">
                <Award className="w-3 h-3" /> Test Mode
              </span>
            )}
            <div className="text-xs font-bold text-[#A5B4FC] uppercase tracking-wider">
              LEVEL: {levelId}
            </div>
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

          <div>
            <AnswerInput 
              question={currentQ} 
              value={answers[currentQ.id]} 
              onChange={handleAnswerChange} 
            />
          </div>

          {/* Inline Train Mode Evaluation Banner */}
          {activeMode === 'train' && currentEval && (
            <div 
              id={`train-eval-banner-${currentQ.id}`}
              className={`mt-6 p-5 sm:p-6 rounded-2xl border-2 transition-all duration-300 animate-in fade-in slide-in-from-bottom-2 ${
                currentEval.correct 
                  ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950' 
                  : 'bg-amber-50/90 border-amber-300 text-amber-950'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
                  currentEval.correct ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-white'
                }`}>
                  {currentEval.correct ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-sm font-black uppercase tracking-wider ${
                      currentEval.correct ? 'text-emerald-700' : 'text-amber-800'
                    }`}>
                      {currentEval.correct ? 'Correct Answer!' : 'Incorrect'}
                    </span>
                    {currentEval.correct && (
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-extrabold rounded-md">
                        +{currentQ.points || 10} pts
                      </span>
                    )}
                  </div>
                  {currentEval.explanation ? (
                    <div className="text-xs sm:text-sm text-slate-700 mt-2 space-y-1.5 leading-relaxed bg-white/80 p-4 rounded-xl border border-slate-200/60">
                      <div className="font-bold text-slate-900 flex items-center gap-1.5 text-xs mb-1">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-500" /> Explanation
                      </div>
                      <p className="whitespace-pre-line text-slate-700">{currentEval.explanation}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600 mt-1">
                      {currentEval.correct ? 'Great job on this concept!' : 'Review this topic to build complete mastery.'}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Spacer so content doesn't get hidden under the fixed bar */}
      <div className="h-32 shrink-0"></div>

      <div className="fixed bottom-0 inset-x-0 bg-[#F8FAFC]/80 backdrop-blur-lg border-t-2 border-[#E0E7FF] p-4 sm:p-6 z-50 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.05)]">
        <div className="w-full max-w-3xl mx-auto flex items-center justify-between">
          <button
            onClick={handlePrev}
            disabled={currentIndex === 0}
            id="runner-prev-btn"
            className={`px-6 py-4 font-black rounded-2xl transition-all ${
              currentIndex === 0 
                ? 'text-[#A5B4FC] bg-transparent cursor-not-allowed opacity-50' 
                : 'text-[#4F46E5] bg-[#E0E7FF] hover:bg-[#C7D2FE] cursor-pointer'
            }`}
          >
            ← PREVIOUS
          </button>
          
          {activeMode === 'train' ? (
            /* Train Mode Action Buttons */
            <div>
              {!currentEval ? (
                <button
                  type="button"
                  id="train-check-answer-btn"
                  onClick={handleCheckAnswer}
                  disabled={isCheckingSingle || !hasAnsweredCurrent}
                  className={`px-8 py-4 font-black rounded-2xl transition-all shadow-lg flex items-center gap-2 ${
                    !hasAnsweredCurrent
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/30 cursor-pointer'
                  }`}
                >
                  {isCheckingSingle ? (
                    <>CHECKING... <span className="animate-spin text-sm">⏳</span></>
                  ) : (
                    <>CHECK ANSWER <Check className="w-5 h-5" /></>
                  )}
                </button>
              ) : isLast ? (
                <button
                  type="button"
                  id="train-finish-btn"
                  onClick={() => setTrainFinished(true)}
                  className="px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl transition-colors shadow-lg shadow-emerald-600/30 flex items-center gap-2 cursor-pointer"
                >
                  FINISH PRACTICE <Sparkles className="w-5 h-5 text-amber-300" />
                </button>
              ) : (
                <button
                  type="button"
                  id="train-next-btn"
                  onClick={handleNext}
                  className="px-8 py-4 bg-[#4F46E5] text-white font-black rounded-2xl hover:bg-[#4338CA] transition-colors shadow-lg shadow-[#4F46E5]/30 flex items-center gap-2 cursor-pointer"
                >
                  NEXT QUESTION <ArrowRight className="w-5 h-5" />
                </button>
              )}
            </div>
          ) : (
            /* Test Mode Action Buttons */
            isLast ? (
              <div className="flex flex-col items-end gap-2">
                {submitError && <span className="text-red-500 font-bold text-sm bg-red-50 px-3 py-1 rounded-lg absolute -top-10">{submitError}</span>}
                <button
                  onClick={requestSubmit}
                  disabled={submitting}
                  id="test-submit-btn"
                  className="px-8 py-4 bg-[#FCD34D] text-[#1E1B4B] font-black rounded-2xl hover:bg-[#FBBF24] transition-colors shadow-lg flex items-center gap-2 cursor-pointer"
                >
                  {submitting ? 'SUBMITTING...' : 'SUBMIT QUEST'} <span className="text-xl">⚡</span>
                </button>
              </div>
            ) : (
              <button
                onClick={handleNext}
                id="test-next-btn"
                className="px-8 py-4 bg-[#4F46E5] text-white font-black rounded-2xl hover:bg-[#4338CA] transition-colors shadow-lg shadow-[#4F46E5]/30 flex items-center gap-2 cursor-pointer"
              >
                NEXT <span className="text-xl">→</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Confirmation Modal for Test Mode */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#1E1B4B]/40 backdrop-blur-sm" id="test-submit-modal">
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
                className="flex-1 px-6 py-4 font-bold text-[#4F46E5] bg-[#E0E7FF] rounded-xl hover:bg-[#C7D2FE] transition-colors cursor-pointer"
              >
                {unansweredIndices.length > 0 ? 'Review Unanswered' : 'Cancel'}
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 px-6 py-4 font-black text-[#1E1B4B] bg-[#FCD34D] rounded-xl hover:bg-[#FBBF24] transition-colors shadow-lg flex items-center justify-center gap-2 cursor-pointer"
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


