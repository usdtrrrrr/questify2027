// hooks/quiz/useQuizAnswers.ts — Answer management and background autosaving hook
import { useEffect, useRef, useCallback } from 'react';
import { Question } from '@/lib/types';
import { isAnswerComplete } from '@/lib/question-types';

interface UseQuizAnswersProps {
  currentAttemptId: string | null;
  activeMode: 'train' | 'test' | 'perfect' | null;
  questions: Question[];
  currentIndex: number;
  answers: Record<string, unknown>;
  setAnswers: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
  trainFinished: boolean;
  loading: boolean;
  setTotalTimeSeconds: React.Dispatch<React.SetStateAction<number>>;
  lastSavedAnswersRef?: React.MutableRefObject<string>;
}

export function useQuizAnswers({
  currentAttemptId,
  activeMode,
  questions,
  currentIndex,
  answers,
  setAnswers,
  trainFinished,
  loading,
  setTotalTimeSeconds,
  lastSavedAnswersRef: externalLastSavedAnswersRef
}: UseQuizAnswersProps) {
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const internalLastSavedAnswersRef = useRef<string>('');
  const lastSavedAnswersRef = externalLastSavedAnswersRef || internalLastSavedAnswersRef;

  const handleAnswerChange = useCallback((val: unknown) => {
    const currentQ = questions[currentIndex];
    if (currentQ) {
      setAnswers(prev => ({ ...prev, [currentQ.id]: val }));
    }
  }, [questions, currentIndex, setAnswers]);

  const isAnswered = useCallback((qId: string) => {
    const q = questions.find(item => item.id === qId);
    if (!q) return false;
    return isAnswerComplete(q, answers[qId]);
  }, [questions, answers]);

  // Debounced auto-save of intermediate answers to server-recorded attempt
  useEffect(() => {
    if (!currentAttemptId || Object.keys(answers).length === 0 || trainFinished) return;

    const serialized = JSON.stringify(answers);
    if (serialized === lastSavedAnswersRef.current) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      fetch(`/api/quest/attempts/${encodeURIComponent(currentAttemptId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers })
      })
        .then(res => {
          if (res.ok) {
            lastSavedAnswersRef.current = serialized;
          }
        })
        .catch(err => {
          console.error('Failed to autosave intermediate answers:', err);
        });
    }, 800);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [answers, currentAttemptId, trainFinished, lastSavedAnswersRef]);

  // Stopwatch timer for Train and Perfect mode (runs continuously across resets)
  useEffect(() => {
    if (loading || trainFinished || (activeMode !== 'train' && activeMode !== 'perfect')) return;

    const timer = setInterval(() => {
      setTotalTimeSeconds(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, trainFinished, activeMode, setTotalTimeSeconds]);

  return {
    handleAnswerChange,
    isAnswered,
    lastSavedAnswersRef
  };
}
