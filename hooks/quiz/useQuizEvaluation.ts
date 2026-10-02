// hooks/quiz/useQuizEvaluation.ts — Single-question evaluation, streak tracking, and background grade sync hook
import { useState, useCallback } from 'react';
import { Question } from '@/lib/types';
import { isAnswerComplete } from '@/lib/question-types';
import { computeAnswerHashClient } from '@/lib/answer-hash';
import { SingleQuestionEvaluation } from './types';

interface UseQuizEvaluationProps {
  testId: string;
  currentAttemptId: string | null;
  activeMode: 'train' | 'test' | 'perfect' | null;
  questions: Question[];
  currentIndex: number;
  answers: Record<string, unknown>;
  bestStreak: number;
  setBestStreak: React.Dispatch<React.SetStateAction<number>>;
  setWrongByQuestion: React.Dispatch<React.SetStateAction<Record<string, number>>>;
}

export function useQuizEvaluation({
  testId,
  currentAttemptId,
  activeMode,
  questions,
  currentIndex,
  answers,
  bestStreak,
  setBestStreak,
  setWrongByQuestion
}: UseQuizEvaluationProps) {
  const [evaluations, setEvaluations] = useState<Record<string, SingleQuestionEvaluation>>({});
  const [isCheckingSingle, setIsCheckingSingle] = useState(false);
  const [streak, setStreak] = useState<number>(0);
  const [firstTryResults, setFirstTryResults] = useState<Record<string, boolean>>({});

  const handleCheckAnswer = useCallback(async () => {
    const currentQ = questions[currentIndex];
    if (!currentQ || !currentAttemptId) return;

    const submittedAns = answers[currentQ.id];

    // GUARD: Block check answer if answer is incomplete or missing in Train / Perfect mode
    if (!isAnswerComplete(currentQ, submittedAns)) {
      return;
    }

    setIsCheckingSingle(true);
    const clientHash = await computeAnswerHashClient(currentQ.question_type, submittedAns);
    const isCorrect = !!currentQ.correctAnswerHash && clientHash === currentQ.correctAnswerHash;

    // Track first-try results
    setFirstTryResults(prev => {
      if (prev[currentQ.id] === undefined) {
        return { ...prev, [currentQ.id]: isCorrect };
      }
      return prev;
    });

    // In Perfect mode, track question causing reset
    if (activeMode === 'perfect' && !isCorrect) {
      setWrongByQuestion(prev => ({
        ...prev,
        [currentQ.id]: (prev[currentQ.id] || 0) + 1
      }));
    }

    // 0ms INSTANT UI TRIGGER: Update streak & bestStreak without blocking UI
    setStreak(prev => {
      const next = isCorrect ? prev + 1 : 0;
      setBestStreak(b => Math.max(b, next));
      return next;
    });

    setEvaluations(prev => ({
      ...prev,
      [currentQ.id]: {
        correct: isCorrect,
        correctAnswer: isCorrect ? submittedAns : null,
        explanation: prev[currentQ.id]?.explanation || ''
      }
    }));
    setIsCheckingSingle(false);

    // Non-blocking fire-and-forget background synchronization to official server endpoint
    fetch('/api/grade/question', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        attemptId: currentAttemptId,
        testId,
        levelId: testId,
        questionId: currentQ.id,
        answer: submittedAns,
        clientResult: isCorrect,
        clientEvaluatedCorrect: isCorrect
      })
    })
      .then(async response => {
        if (response.ok) {
          const data = await response.json();
          if (data && data.success) {
            setEvaluations(prev => ({
              ...prev,
              [currentQ.id]: {
                correct: isCorrect,
                correctAnswer: data.correctAnswer,
                explanation: data.explanation || ''
              }
            }));
          }
        }
      })
      .catch(err => {
        console.error('Background question grading sync error:', err);
      });
  }, [currentIndex, questions, testId, answers, currentAttemptId, activeMode, setBestStreak, setWrongByQuestion]);

  return {
    evaluations,
    setEvaluations,
    isCheckingSingle,
    streak,
    setStreak,
    firstTryResults,
    setFirstTryResults,
    handleCheckAnswer
  };
}
