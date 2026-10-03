// hooks/quiz/useQuizNavigation.ts — Navigation, index control, and keyboard shortcuts hook
import { useState, useEffect, useCallback } from 'react';
import { Question } from '@/lib/types';
import { isAnswerComplete } from '@/lib/question-types';
import { shuffleQuestionsAndOptions, SingleQuestionEvaluation } from './types';

interface UseQuizNavigationProps {
  activeMode: 'train' | 'test' | 'perfect' | null;
  questions: Question[];
  rawQuestionsRef: React.RefObject<Question[]>;
  evaluations: Record<string, SingleQuestionEvaluation>;
  answers: Record<string, unknown>;
  loading: boolean;
  submitting: boolean;
  showModal: boolean;
  showModePicker: boolean;
  trainFinished: boolean;
  handleCheckAnswer: () => Promise<void>;
  requestSubmit: () => void;
  setTrainFinished: (val: boolean) => void;
  setStreak: (val: number) => void;
  setAnswers: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
  setEvaluations: React.Dispatch<React.SetStateAction<Record<string, SingleQuestionEvaluation>>>;
  setPerfectResetCount: React.Dispatch<React.SetStateAction<number>>;
  setQuestions: React.Dispatch<React.SetStateAction<Question[]>>;
  currentIndex: number;
  setCurrentIndex: React.Dispatch<React.SetStateAction<number>>;
}

export function useQuizNavigation({
  activeMode,
  questions,
  rawQuestionsRef,
  evaluations,
  answers,
  loading,
  submitting,
  showModal,
  showModePicker,
  trainFinished,
  handleCheckAnswer,
  requestSubmit,
  setTrainFinished,
  setStreak,
  setAnswers,
  setEvaluations,
  setPerfectResetCount,
  setQuestions,
  currentIndex,
  setCurrentIndex
}: UseQuizNavigationProps) {
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});

  const toggleFlag = useCallback((qId: string) => {
    if (activeMode === 'perfect') return;
    setFlagged(prev => ({ ...prev, [qId]: !prev[qId] }));
  }, [activeMode]);

  const handleNext = useCallback(() => {
    if (activeMode === 'train') {
      const currentQ = questions[currentIndex];
      const currentEval = currentQ ? evaluations[currentQ.id] : null;

      if (!currentEval) {
        if (!currentQ || !isAnswerComplete(currentQ, answers[currentQ.id])) {
          return;
        }
        handleCheckAnswer();
        return;
      }
      if (currentIndex === questions.length - 1) {
        setTrainFinished(true);
        return;
      }
    }

    if (activeMode === 'perfect') {
      const currentQ = questions[currentIndex];
      const currentEval = currentQ ? evaluations[currentQ.id] : null;

      if (!currentEval) {
        if (!currentQ || !isAnswerComplete(currentQ, answers[currentQ.id])) {
          return;
        }
        handleCheckAnswer();
        return;
      }

      if (currentEval.correct === false) {
        setStreak(0);
        setAnswers({});
        setEvaluations({});
        setCurrentIndex(0);
        setPerfectResetCount(prev => prev + 1);
        const source = rawQuestionsRef.current.length > 0 ? rawQuestionsRef.current : questions;
        setQuestions(shuffleQuestionsAndOptions(source));
        return;
      }

      if (currentIndex === questions.length - 1) {
        setTrainFinished(true);
        return;
      }
    }

    setCurrentIndex(prev => prev < questions.length - 1 ? prev + 1 : prev);
  }, [
    activeMode,
    currentIndex,
    evaluations,
    handleCheckAnswer,
    questions,
    answers,
    rawQuestionsRef,
    setTrainFinished,
    setStreak,
    setAnswers,
    setEvaluations,
    setPerfectResetCount,
    setQuestions,
    setCurrentIndex
  ]);

  const handlePrev = useCallback(() => {
    setCurrentIndex(prev => prev > 0 ? prev - 1 : prev);
  }, [setCurrentIndex]);

  // Keyboard navigation shortcuts
  useEffect(() => {
    if (loading || questions.length === 0 || showModal || showModePicker || trainFinished) return;

    const handleKeyDown = (e: KeyboardEvent) => {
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
        if (activeMode === 'train' || activeMode === 'perfect') {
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
  }, [
    currentIndex,
    questions.length,
    loading,
    submitting,
    showModal,
    showModePicker,
    trainFinished,
    activeMode,
    handlePrev,
    handleNext,
    requestSubmit
  ]);

  return {
    currentIndex,
    setCurrentIndex,
    flagged,
    toggleFlag,
    handleNext,
    handlePrev
  };
}
