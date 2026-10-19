// hooks/quiz/useQuizInit.ts — Quest initialization, preview mode, and mode selection hook
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Question } from '@/lib/types';
import { getQuestData } from '@/app/quest/[testId]/actions';
import { startQuestAttempt } from '@/lib/api/quest-client';
import { shuffleArray } from './types';

interface UseQuizInitProps {
  testId: string;
  queryAttemptId: string | null;
  providedCode: string | null;
  preview?: boolean | string | null;
  queryMode?: string | null;
}

export function useQuizInit({
  testId,
  queryAttemptId,
  providedCode,
  preview,
  queryMode
}: UseQuizInitProps) {
  const router = useRouter();
  const isPreviewParam = preview === true || preview === 'true';

  const rawQuestionsRef = useRef<Question[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [testTitle, setTestTitle] = useState<string>('');
  const [allowedModes, setAllowedModes] = useState<string[]>(['test']);
  const [activeMode, setActiveMode] = useState<'train' | 'test' | 'perfect' | null>(null);
  const [currentAttemptId, setCurrentAttemptId] = useState<string | null>(queryAttemptId);
  const currentAttemptIdRef = useRef<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [showModePicker, setShowModePicker] = useState(false);
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [isPreview, setIsPreview] = useState<boolean>(isPreviewParam);
  const [isCompletedAttempt, setIsCompletedAttempt] = useState<boolean>(false);
  const [completedResultId, setCompletedResultId] = useState<string | null>(null);
  const [completedAttemptId, setCompletedAttemptId] = useState<string | null>(null);
  const pendingModeRef = useRef<'train' | 'test' | 'perfect' | null>(null);

  const [startedAtTime, setStartedAtTime] = useState<Date | null>(null);
  const [completedAtTime, setCompletedAtTime] = useState<Date | null>(null);
  const [testDuration, setTestDuration] = useState<string>('45m');
  const [totalTimeSeconds, setTotalTimeSeconds] = useState<number>(0);
  const [perfectResetCount, setPerfectResetCount] = useState<number>(0);
  const [wrongByQuestion, setWrongByQuestion] = useState<Record<string, number>>({});
  const [bestStreak, setBestStreak] = useState<number>(0);

  const [retryTrigger, setRetryTrigger] = useState(0);

  const retryInitQuest = useCallback(() => {
    setAccessError(null);
    setLoading(true);
    setRetryTrigger(prev => prev + 1);
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function initQuest() {
      if (queryAttemptId && currentAttemptIdRef.current === queryAttemptId) {
        return;
      }

      setLoading(true);
      setAccessError(null);
      try {
        if (queryAttemptId) {
          const data = await getQuestData(testId, queryAttemptId, providedCode, isPreviewParam);
          if (!isMounted) return;

          rawQuestionsRef.current = data.questions;
          setTestTitle(data.testTitle);
          setAllowedModes(data.allowedModes);
          setIsPreview(Boolean(data.isPreview || data.isDraft || isPreviewParam));

          if (data.isCompletedAttempt) {
            setIsCompletedAttempt(true);
            setCompletedResultId(data.completedResultId || null);
            setCompletedAttemptId(data.completedAttemptId || queryAttemptId);
            setLoading(false);
            setShowModePicker(false);
            return;
          }

          const serverMode = data.attempt?.mode || (queryMode === 'train' || queryMode === 'test' || queryMode === 'perfect' ? queryMode : 'test');
          setActiveMode(serverMode);
          const resolvedAttemptId = data.attempt?.id || queryAttemptId;
          setCurrentAttemptId(resolvedAttemptId);
          currentAttemptIdRef.current = resolvedAttemptId;
          setShowModePicker(false);

          if (data.attempt?.startedAt) setStartedAtTime(new Date(data.attempt.startedAt));
          if (data.attempt?.completedAt) setCompletedAtTime(new Date(data.attempt.completedAt));
          if (data.duration) setTestDuration(data.duration);
          if (typeof data.attempt?.totalTimeSeconds === 'number') setTotalTimeSeconds(data.attempt.totalTimeSeconds);
          if (typeof data.attempt?.resetCount === 'number') setPerfectResetCount(data.attempt.resetCount);
          if (data.attempt?.wrongByQuestion && typeof data.attempt.wrongByQuestion === 'object') setWrongByQuestion(data.attempt.wrongByQuestion);
          if (typeof data.attempt?.bestStreak === 'number') setBestStreak(data.attempt.bestStreak);
          if (data.attempt?.answers && typeof data.attempt.answers === 'object') setAnswers(data.attempt.answers);

          setQuestions(serverMode === 'train' ? [...data.questions] : shuffleArray(data.questions));
          setLoading(false);
        } else {
          const data = await getQuestData(testId, null, providedCode, isPreviewParam);
          if (!isMounted) return;

          rawQuestionsRef.current = data.questions;
          setTestTitle(data.testTitle);
          setIsPreview(Boolean(data.isPreview || data.isDraft || isPreviewParam));
          const modes = Array.isArray(data.allowedModes) && data.allowedModes.length > 0 ? data.allowedModes : ['test'];
          setAllowedModes(modes);

          const requestedMode =
            queryMode === 'train' || queryMode === 'test' || queryMode === 'perfect'
              ? queryMode
              : null;

          if (requestedMode && modes.includes(requestedMode)) {
            const startData = await startQuestAttempt({ testId, mode: requestedMode, code: providedCode, preview: isPreviewParam });
            if (!isMounted) return;

            setActiveMode(requestedMode);
            setCurrentAttemptId(startData.attemptId);
            currentAttemptIdRef.current = startData.attemptId;
            const startMoment = startData.attempt?.startedAt || startData.startedAt ? new Date(startData.attempt?.startedAt || startData.startedAt!) : new Date();
            setStartedAtTime(startMoment);
            if (data.duration) setTestDuration(data.duration);
            setShowModePicker(false);
            setQuestions(requestedMode === 'train' ? [...data.questions] : shuffleArray(data.questions));

            const codeParam = providedCode ? `&code=${encodeURIComponent(providedCode)}` : '';
            const previewParam = isPreviewParam ? '&preview=true' : '';
            router.replace(`/quest/${encodeURIComponent(testId)}?attemptId=${startData.attemptId}&mode=${requestedMode}${codeParam}${previewParam}`);
            setLoading(false);
          } else if (modes.length === 1) {
            const targetMode: 'train' | 'test' | 'perfect' = modes[0] === 'train' ? 'train' : modes[0] === 'perfect' ? 'perfect' : 'test';
            const startData = await startQuestAttempt({ testId, mode: targetMode, code: providedCode, preview: isPreviewParam });
            if (!isMounted) return;

            setActiveMode(targetMode);
            setCurrentAttemptId(startData.attemptId);
            currentAttemptIdRef.current = startData.attemptId;
            const startMoment = startData.attempt?.startedAt || startData.startedAt ? new Date(startData.attempt?.startedAt || startData.startedAt!) : new Date();
            setStartedAtTime(startMoment);
            if (data.duration) setTestDuration(data.duration);
            setShowModePicker(false);
            setQuestions(targetMode === 'train' ? [...data.questions] : shuffleArray(data.questions));

            const codeParam = providedCode ? `&code=${encodeURIComponent(providedCode)}` : '';
            const previewParam = isPreviewParam ? '&preview=true' : '';
            router.replace(`/quest/${encodeURIComponent(testId)}?attemptId=${startData.attemptId}&mode=${targetMode}${codeParam}${previewParam}`);
            setLoading(false);
          } else {
            setQuestions([...data.questions]);
            if (data.duration) setTestDuration(data.duration);
            setShowModePicker(true);
            setLoading(false);
          }
        }
      } catch (err: any) {
        if (!isMounted) return;
        console.error('Error initializing quest:', err);
        setAccessError(err?.message || 'Access Restricted');
        setLoading(false);
      }
    }

    initQuest();
    return () => { isMounted = false; };
  }, [testId, queryAttemptId, providedCode, isPreviewParam, queryMode, router, retryTrigger]);

  const handleSelectMode = async (mode: 'train' | 'test' | 'perfect', customGuestName?: string) => {
    try {
      setLoading(true);
      let guestName = customGuestName || null;
      let guestSessionId: string | null = null;
      if (typeof window !== 'undefined') {
        guestName = guestName || localStorage.getItem('questify_guest_name');
        guestSessionId = localStorage.getItem('questify_guest_session_id');
        if (!guestSessionId) {
          guestSessionId = 'guest_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
          localStorage.setItem('questify_guest_session_id', guestSessionId);
        }
      }

      const data = await startQuestAttempt({ testId, mode, code: providedCode, guestName, guestSessionId, preview: isPreviewParam });
      setActiveMode(mode);
      setCurrentAttemptId(data.attemptId);
      currentAttemptIdRef.current = data.attemptId;
      const startMoment = data.attempt?.startedAt || data.startedAt ? new Date(data.attempt?.startedAt || data.startedAt!) : new Date();
      setStartedAtTime(startMoment);
      setShowModePicker(false);
      setShowGuestModal(false);

      const sourceQuestions = rawQuestionsRef.current.length > 0 ? rawQuestionsRef.current : questions;
      setQuestions(mode === 'test' ? shuffleArray(sourceQuestions) : [...sourceQuestions]);

      const codeParam = providedCode ? `&code=${encodeURIComponent(providedCode)}` : '';
      const previewParam = isPreviewParam ? '&preview=true' : '';
      router.replace(`/quest/${encodeURIComponent(testId)}?attemptId=${data.attemptId}${codeParam}${previewParam}`);
      setLoading(false);
    } catch (err: any) {
      console.error('Error selecting mode:', err);
      if (err.code === 'GUEST_TEST_MODE_BLOCKED') {
        setAccessError('Chế độ Thi Thử (Test Mode) yêu cầu đăng nhập tài khoản chính thức.');
      } else if (err.code === 'PASSCODE_RATE_LIMITED') {
        setAccessError('Bạn đã nhập sai mã passcode quá nhiều lần. Vui lòng đợi.');
      } else {
        setAccessError(err.message || 'Could not start quest attempt');
      }
      setLoading(false);
    }
  };

  const handleGuestNameSubmit = (name: string) => {
    if (typeof window !== 'undefined') localStorage.setItem('questify_guest_name', name);
    setShowGuestModal(false);
    handleSelectMode(pendingModeRef.current || 'train', name);
  };

  return {
    rawQuestionsRef,
    questions,
    setQuestions,
    testTitle,
    allowedModes,
    activeMode,
    setActiveMode,
    currentAttemptId,
    setCurrentAttemptId,
    currentAttemptIdRef,
    answers,
    setAnswers,
    loading,
    setLoading,
    accessError,
    setAccessError,
    showModePicker,
    setShowModePicker,
    showGuestModal,
    setShowGuestModal,
    isPreview,
    isCompletedAttempt,
    completedResultId,
    completedAttemptId,
    pendingModeRef,
    startedAtTime,
    setStartedAtTime,
    completedAtTime,
    setCompletedAtTime,
    testDuration,
    setTestDuration,
    totalTimeSeconds,
    setTotalTimeSeconds,
    perfectResetCount,
    setPerfectResetCount,
    wrongByQuestion,
    setWrongByQuestion,
    bestStreak,
    setBestStreak,
    retryInitQuest,
    handleSelectMode,
    handleGuestNameSubmit
  };
}
