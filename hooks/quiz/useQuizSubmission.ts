// hooks/quiz/useQuizSubmission.ts — Quest submission, retry practice, and completion lifecycle hook
import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Question } from '@/lib/types';
import { startQuestAttempt, patchQuestAttempt } from '@/lib/api/quest-client';
import { shuffleArray, SingleQuestionEvaluation } from './types';

interface UseQuizSubmissionProps {
  testId: string;
  providedCode: string | null;
  currentAttemptId: string | null;
  activeMode: 'train' | 'test' | 'perfect' | null;
  displayedQuestions: Question[];
  rawQuestionsRef: React.RefObject<Question[]>;
  questions: Question[];
  answers: Record<string, unknown>;
  evaluations: Record<string, SingleQuestionEvaluation>;
  firstTryResults: Record<string, boolean>;
  bestStreak: number;
  totalTimeSeconds: number;
  perfectResetCount: number;
  wrongByQuestion: Record<string, number>;
  timerTotalTimeSeconds?: number;
  lastSavedAnswersRef: React.MutableRefObject<string>;
  setQuestions: React.Dispatch<React.SetStateAction<Question[]>>;
  setAnswers: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
  setEvaluations: React.Dispatch<React.SetStateAction<Record<string, SingleQuestionEvaluation>>>;
  setCurrentIndex: React.Dispatch<React.SetStateAction<number>>;
  setStreak: React.Dispatch<React.SetStateAction<number>>;
  setBestStreak: React.Dispatch<React.SetStateAction<number>>;
  setFirstTryResults: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  setWrongByQuestion: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  setPerfectResetCount: React.Dispatch<React.SetStateAction<number>>;
  setTotalTimeSeconds: React.Dispatch<React.SetStateAction<number>>;
  setCurrentAttemptId: React.Dispatch<React.SetStateAction<string | null>>;
  currentAttemptIdRef: React.MutableRefObject<string | null>;
  setActiveMode: React.Dispatch<React.SetStateAction<'train' | 'test' | 'perfect' | null>>;
  initialCompletedAt?: Date | null;
  setIsCompleted?: (val: boolean) => void;
  setAccessError: React.Dispatch<React.SetStateAction<string | null>>;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
}

export function useQuizSubmission(props: UseQuizSubmissionProps) {
  const {
    testId, providedCode, currentAttemptId, activeMode, displayedQuestions, rawQuestionsRef,
    questions, answers, evaluations, firstTryResults, bestStreak, totalTimeSeconds,
    perfectResetCount, wrongByQuestion, timerTotalTimeSeconds, lastSavedAnswersRef,
    setQuestions, setAnswers, setEvaluations, setCurrentIndex, setStreak, setBestStreak,
    setFirstTryResults, setWrongByQuestion, setPerfectResetCount, setTotalTimeSeconds,
    setCurrentAttemptId, currentAttemptIdRef, setActiveMode, setAccessError, setLoading,
    initialCompletedAt, setIsCompleted
  } = props;

  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [trainFinished, setTrainFinished] = useState(false);
  const [completedAtTime, setCompletedAtTime] = useState<Date | null>(() => initialCompletedAt || null);
  const completedAttemptRef = useRef<string | null>(null);

  useEffect(() => {
    if (initialCompletedAt && !completedAtTime) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCompletedAtTime(initialCompletedAt);
    }
  }, [initialCompletedAt, completedAtTime]);

  const requestSubmit = useCallback(() => setShowModal(true), []);

  const handleSubmit = useCallback(async () => {
    setShowModal(false);
    setSubmitting(true);
    setSubmitError(null);
    setIsCompleted?.(true);
    setCompletedAtTime(new Date());
    try {
      const effectiveTotalTime = timerTotalTimeSeconds || totalTimeSeconds;
      const response = await fetch('/api/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testId, answers, attemptId: currentAttemptId, totalTimeSeconds: effectiveTotalTime })
      });
      
      const resultData = await response.json().catch(() => ({}));
      if (!response.ok || !resultData.success) {
        throw new Error(resultData.error || 'Failed to submit quest. Please try again.');
      }
      
      const resultId = resultData._id || resultData.resultId;
      router.push(resultId ? `/results?id=${resultId}` : '/results');
    } catch (e: any) {
      console.error(e);
      setSubmitError(e.message || 'An error occurred.');
      setSubmitting(false);
    }
  }, [testId, answers, currentAttemptId, timerTotalTimeSeconds, totalTimeSeconds, router, setIsCompleted]);

  // Mark attempt as completed on server when train or perfect mode finishes
  useEffect(() => {
    if (!trainFinished || !currentAttemptId || (activeMode !== 'train' && activeMode !== 'perfect')) return;
    if (completedAttemptRef.current === currentAttemptId) return;
    completedAttemptRef.current = currentAttemptId;

    const totalQuestions = displayedQuestions.length;
    const correctCount = Object.values(evaluations).filter(e => e.correct).length;
    const finishDate = new Date();
    setCompletedAtTime(prev => prev || finishDate);
    setIsCompleted?.(true);

    const payload: Record<string, any> = {
      status: 'completed',
      answers,
      totalTimeSeconds,
      completedAt: finishDate.toISOString()
    };

    if (activeMode === 'train') {
      payload.finalScore = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
      payload.bestStreak = bestStreak || correctCount;
      payload.firstTryCorrect = Object.values(firstTryResults).filter(v => v === true).length;
      payload.firstTryIncorrect = Object.values(firstTryResults).filter(v => v === false).length;
    } else if (activeMode === 'perfect') {
      payload.finalScore = 100;
      payload.resetCount = perfectResetCount;
      payload.wrongByQuestion = wrongByQuestion;
    }

    patchQuestAttempt(currentAttemptId, payload)
      .then(() => { lastSavedAnswersRef.current = JSON.stringify(answers); })
      .catch(err => console.error('Failed to mark attempt as completed:', err));
  }, [trainFinished, currentAttemptId, activeMode, answers, evaluations, firstTryResults, bestStreak, totalTimeSeconds, perfectResetCount, wrongByQuestion, displayedQuestions.length, lastSavedAnswersRef, setIsCompleted]);

  const handlePracticeWrongOnly = useCallback((wrongQuestionIds: string[]) => {
    if (wrongQuestionIds.length === 0) return;
    const pool = rawQuestionsRef.current.length > 0 ? rawQuestionsRef.current : questions;
    const filtered = pool.filter(q => wrongQuestionIds.includes(q.id));
    if (filtered.length > 0) {
      setQuestions([...filtered]);
      setAnswers({});
      setEvaluations({});
      setCurrentIndex(0);
      setTrainFinished(false);
      setStreak(0);
    }
  }, [questions, rawQuestionsRef, setQuestions, setAnswers, setEvaluations, setCurrentIndex, setStreak]);

  const resetQuestState = (attemptId: string, mode: 'train' | 'test' | 'perfect') => {
    setStreak(0);
    setBestStreak(0);
    setFirstTryResults({});
    setWrongByQuestion({});
    setPerfectResetCount(0);
    setTotalTimeSeconds(0);
    setAnswers({});
    setEvaluations({});
    setCurrentIndex(0);
    setTrainFinished(false);
    setCompletedAtTime(null);
    props.setIsCompleted?.(false);
    setCurrentAttemptId(attemptId);
    currentAttemptIdRef.current = attemptId;
    completedAttemptRef.current = null;
    lastSavedAnswersRef.current = '';
    setActiveMode(mode);
    if (rawQuestionsRef.current.length > 0) {
      setQuestions(mode === 'train' ? [...rawQuestionsRef.current] : shuffleArray(rawQuestionsRef.current));
    }
    const codeParam = providedCode ? `&code=${encodeURIComponent(providedCode)}` : '';
    router.replace(`/quest/${encodeURIComponent(testId)}?attemptId=${attemptId}${codeParam}`);
  };

  const handleRestartPractice = async () => {
    try {
      setLoading(true);
      const targetMode = activeMode || 'train';
      const data = await startQuestAttempt({ testId, mode: targetMode, code: providedCode });
      resetQuestState(data.attemptId, targetMode);
    } catch (err: any) {
      console.error('Error restarting practice:', err);
      setAccessError(err.message || 'Could not restart practice.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartGradedTestFromTrain = async () => {
    try {
      setLoading(true);
      const data = await startQuestAttempt({ testId, mode: 'test', code: providedCode });
      resetQuestState(data.attemptId, 'test');
    } catch (err: any) {
      console.error('Error starting graded test:', err);
      setAccessError(err.message || 'Could not start graded test.');
    } finally {
      setLoading(false);
    }
  };

  return {
    submitting,
    submitError,
    showModal,
    setShowModal,
    trainFinished,
    setTrainFinished,
    completedAtTime,
    requestSubmit,
    handleSubmit,
    handleRestartPractice,
    handlePracticeWrongOnly,
    handleStartGradedTestFromTrain
  };
}
