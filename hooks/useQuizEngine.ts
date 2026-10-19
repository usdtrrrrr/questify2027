// hooks/useQuizEngine.ts — Main orchestrator hook for quiz runner engine
'use client';

import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Question } from '@/lib/types';
import { shuffleQuestionOptions, generateQuestionSeed } from '@/lib/shuffle-options';
import { useQuestTimer } from './useQuestTimer';
import { SingleQuestionEvaluation, shuffleArray, shuffleQuestionsAndOptions } from './quiz/types';
import { useQuizInit } from './quiz/useQuizInit';
import { useQuizAnswers } from './quiz/useQuizAnswers';
import { useQuizEvaluation } from './quiz/useQuizEvaluation';
import { useQuizNavigation } from './quiz/useQuizNavigation';
import { useQuizSubmission } from './quiz/useQuizSubmission';

export type { SingleQuestionEvaluation };
export { shuffleArray, shuffleQuestionsAndOptions };

export function useQuizEngine(
  testId: string,
  queryAttemptId: string | null,
  providedCode: string | null = null,
  preview: boolean | string | null = null,
  queryMode: string | null = null
) {
  // 1. Initialization and mode selection hook
  const init = useQuizInit({
    testId,
    queryAttemptId,
    providedCode,
    preview,
    queryMode
  });

  const [currentIndex, setCurrentIndex] = useState(0);

  // Deterministic seeded shuffling of options, statements, and definitions
  const displayedQuestions: Question[] = useMemo(() => {
    if (!init.currentAttemptId || init.questions.length === 0) return init.questions;
    return init.questions.map(q => {
      const seed = generateQuestionSeed(
        init.currentAttemptId!,
        q.id,
        init.activeMode === 'perfect' ? init.perfectResetCount : 0
      );
      return shuffleQuestionOptions(q, seed);
    });
  }, [init.questions, init.currentAttemptId, init.activeMode, init.perfectResetCount]);

  // 2. Evaluation state and background grading
  const evaluation = useQuizEvaluation({
    testId,
    currentAttemptId: init.currentAttemptId,
    activeMode: init.activeMode,
    questions: displayedQuestions,
    currentIndex,
    answers: init.answers,
    bestStreak: init.bestStreak,
    setBestStreak: init.setBestStreak,
    setWrongByQuestion: init.setWrongByQuestion
  });

  const handleSubmitRef = useRef<() => Promise<void>>(() => Promise.resolve());
  const lastSavedAnswersRef = useRef<string>('');
  const [isCompletedState, setIsCompletedState] = useState(false);

  // 3. Quest timer (strictly stopped when finished or already completed)
  const questTimer = useQuestTimer({
    mode: init.activeMode,
    startedAt: init.startedAtTime,
    rawDuration: init.testDuration,
    onTimeExpired: useCallback(() => {
      if (init.activeMode === 'test') {
        handleSubmitRef.current();
      }
    }, [init.activeMode]),
    isCompleted: isCompletedState || Boolean(init.isCompletedAttempt)
  });

  // 4. Submission, retry practice, and completion lifecycle hook
  const submission = useQuizSubmission({
    testId,
    providedCode,
    currentAttemptId: init.currentAttemptId,
    activeMode: init.activeMode,
    displayedQuestions,
    rawQuestionsRef: init.rawQuestionsRef,
    questions: init.questions,
    answers: init.answers,
    evaluations: evaluation.evaluations,
    firstTryResults: evaluation.firstTryResults,
    bestStreak: init.bestStreak,
    totalTimeSeconds: init.totalTimeSeconds,
    perfectResetCount: init.perfectResetCount,
    wrongByQuestion: init.wrongByQuestion,
    timerTotalTimeSeconds: questTimer.totalTimeSeconds,
    initialCompletedAt: init.completedAtTime,
    setIsCompleted: setIsCompletedState,
    lastSavedAnswersRef,
    setQuestions: init.setQuestions,
    setAnswers: init.setAnswers,
    setEvaluations: evaluation.setEvaluations,
    setCurrentIndex,
    setStreak: evaluation.setStreak,
    setBestStreak: init.setBestStreak,
    setFirstTryResults: evaluation.setFirstTryResults,
    setWrongByQuestion: init.setWrongByQuestion,
    setPerfectResetCount: init.setPerfectResetCount,
    setTotalTimeSeconds: init.setTotalTimeSeconds,
    setCurrentAttemptId: init.setCurrentAttemptId,
    currentAttemptIdRef: init.currentAttemptIdRef,
    setActiveMode: init.setActiveMode,
    setAccessError: init.setAccessError,
    setLoading: init.setLoading
  });

  // 5. Answers management and background auto-save hook
  const answersManager = useQuizAnswers({
    currentAttemptId: init.currentAttemptId,
    activeMode: init.activeMode,
    questions: displayedQuestions,
    currentIndex,
    answers: init.answers,
    setAnswers: init.setAnswers,
    trainFinished: submission.trainFinished,
    loading: init.loading,
    setTotalTimeSeconds: init.setTotalTimeSeconds,
    lastSavedAnswersRef
  });

  useEffect(() => {
    handleSubmitRef.current = submission.handleSubmit;
  }, [submission.handleSubmit]);

  // 6. Navigation and keyboard controls hook
  const navigation = useQuizNavigation({
    activeMode: init.activeMode,
    questions: displayedQuestions,
    rawQuestionsRef: init.rawQuestionsRef,
    evaluations: evaluation.evaluations,
    answers: init.answers,
    loading: init.loading,
    submitting: submission.submitting,
    showModal: submission.showModal,
    showModePicker: init.showModePicker,
    trainFinished: submission.trainFinished,
    handleCheckAnswer: evaluation.handleCheckAnswer,
    requestSubmit: submission.requestSubmit,
    setTrainFinished: submission.setTrainFinished,
    setStreak: evaluation.setStreak,
    setAnswers: init.setAnswers,
    setEvaluations: evaluation.setEvaluations,
    setPerfectResetCount: init.setPerfectResetCount,
    setQuestions: init.setQuestions,
    currentIndex,
    setCurrentIndex
  });

  return {
    questions: displayedQuestions,
    rawQuestions: init.questions,
    perfectResetCount: init.perfectResetCount,
    testTitle: init.testTitle,
    allowedModes: init.allowedModes,
    activeMode: init.activeMode,
    currentAttemptId: init.currentAttemptId,
    currentIndex: navigation.currentIndex,
    setCurrentIndex: navigation.setCurrentIndex,
    answers: init.answers,
    loading: init.loading,
    accessError: init.accessError,
    submitting: submission.submitting,
    submitError: submission.submitError,
    showModal: submission.showModal,
    setShowModal: submission.setShowModal,
    showModePicker: init.showModePicker,
    showGuestModal: init.showGuestModal,
    setShowGuestModal: init.setShowGuestModal,
    handleGuestNameSubmit: init.handleGuestNameSubmit,
    isPreview: init.isPreview,
    isCompletedAttempt: init.isCompletedAttempt,
    completedResultId: init.completedResultId,
    completedAttemptId: init.completedAttemptId,
    evaluations: evaluation.evaluations,
    isCheckingSingle: evaluation.isCheckingSingle,
    trainFinished: submission.trainFinished,
    streak: evaluation.streak,
    bestStreak: init.bestStreak,
    firstTryResults: evaluation.firstTryResults,
    wrongByQuestion: init.wrongByQuestion,
    totalTimeSeconds: init.totalTimeSeconds,
    setTrainFinished: submission.setTrainFinished,
    handleSelectMode: init.handleSelectMode,
    handleAnswerChange: answersManager.handleAnswerChange,
    isAnswered: answersManager.isAnswered,
    handleCheckAnswer: evaluation.handleCheckAnswer,
    handleNext: navigation.handleNext,
    handlePrev: navigation.handlePrev,
    handleSubmit: submission.handleSubmit,
    requestSubmit: submission.requestSubmit,
    handleRestartPractice: submission.handleRestartPractice,
    handlePracticeWrongOnly: submission.handlePracticeWrongOnly,
    handleStartGradedTestFromTrain: submission.handleStartGradedTestFromTrain,
    flagged: navigation.flagged,
    toggleFlag: navigation.toggleFlag,
    retryInitQuest: init.retryInitQuest,
    timerFormattedTime: questTimer.formattedTime,
    timerSecondsRemaining: questTimer.secondsRemaining,
    timerSecondsElapsed: questTimer.secondsElapsed,
    timerTotalDurationSeconds: questTimer.totalDurationSeconds,
    timerIsUnderTwoMinutes: questTimer.isUnderTwoMinutes,
    timerIsExpired: questTimer.isExpired,
    startedAtTime: init.startedAtTime,
    completedAtTime: submission.completedAtTime || init.completedAtTime
  };
}
