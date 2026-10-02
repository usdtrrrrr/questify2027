'use client';
/* eslint-disable react-hooks/immutability */

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Question } from '@/lib/types';
import { getQuestData } from '@/app/quest/[testId]/actions';
import { computeAnswerHashClient } from '@/lib/answer-hash';
import { isAnswerComplete } from '@/lib/question-types';
import { shuffleQuestionOptions, generateQuestionSeed } from '@/lib/shuffle-options';
import { useQuestTimer } from './useQuestTimer';

export interface SingleQuestionEvaluation {
  correct: boolean;
  correctAnswer: unknown;
  explanation: string;
}

/**
 * Fisher-Yates shuffle algorithm for client-side question randomization in test mode
 */
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function shuffleQuestionsAndOptions(questionsList: Question[]): Question[] {
  return shuffleArray(questionsList).map(q => {
    if ((q.question_type === 'single_choice' || q.question_type === 'multiple_choice') && Array.isArray(q.options)) {
      return { ...q, options: shuffleArray(q.options) };
    }
    return { ...q };
  });
}

export function useQuizEngine(
  testId: string,
  queryAttemptId: string | null,
  providedCode: string | null = null
) {
  const router = useRouter();
  
  const rawQuestionsRef = useRef<Question[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [testTitle, setTestTitle] = useState<string>('');
  const [allowedModes, setAllowedModes] = useState<string[]>(['test']);
  const [activeMode, setActiveMode] = useState<'train' | 'test' | 'perfect' | null>(null);
  const [currentAttemptId, setCurrentAttemptId] = useState<string | null>(queryAttemptId);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showModePicker, setShowModePicker] = useState(false);
  const [showGuestModal, setShowGuestModal] = useState(false);
  const pendingModeRef = useRef<'train' | 'test' | 'perfect' | null>(null);

  // Train & Perfect Mode specific states
  const [evaluations, setEvaluations] = useState<Record<string, SingleQuestionEvaluation>>({});
  const [isCheckingSingle, setIsCheckingSingle] = useState(false);
  const [trainFinished, setTrainFinished] = useState(false);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [firstTryResults, setFirstTryResults] = useState<Record<string, boolean>>({});
  const [perfectResetCount, setPerfectResetCount] = useState<number>(0);
  const [wrongByQuestion, setWrongByQuestion] = useState<Record<string, number>>({});
  const [totalTimeSeconds, setTotalTimeSeconds] = useState<number>(0);
  const [startedAtTime, setStartedAtTime] = useState<Date | null>(null);
  const [completedAtTime, setCompletedAtTime] = useState<Date | null>(null);
  const [testDuration, setTestDuration] = useState<string>('45m');

  const handleSubmitRef = useRef<() => void>(() => {});

  const questTimer = useQuestTimer({
    mode: activeMode,
    startedAt: startedAtTime,
    rawDuration: testDuration,
    onTimeExpired: useCallback(() => {
      if (activeMode === 'test' && !submitting && !trainFinished) {
        handleSubmitRef.current();
      }
    }, [activeMode, submitting, trainFinished]),
    isCompleted: trainFinished || submitting
  });

  // Deterministic seeded shuffling of options, statements, and definitions
  const displayedQuestions = useMemo(() => {
    if (!currentAttemptId || questions.length === 0) return questions;
    return questions.map(q => {
      const seed = generateQuestionSeed(
        currentAttemptId,
        q.id,
        activeMode === 'perfect' ? perfectResetCount : 0
      );
      return shuffleQuestionOptions(q, seed);
    });
  }, [questions, currentAttemptId, activeMode, perfectResetCount]);

  // Table of Contents / Flagging specific state
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const currentAttemptIdRef = useRef<string | null>(null);
  const [retryTrigger, setRetryTrigger] = useState(0);

  const retryInitQuest = useCallback(() => {
    setAccessError(null);
    setLoading(true);
    setRetryTrigger(prev => prev + 1);
  }, []);

  const toggleFlag = useCallback((qId: string) => {
    if (activeMode === 'perfect') return;
    setFlagged(prev => ({ ...prev, [qId]: !prev[qId] }));
  }, [activeMode]);

  useEffect(() => {
    let isMounted = true;

    async function initQuest() {
      // If we already transitioned to this attempt ID in memory, skip redundant re-fetch
      if (queryAttemptId && currentAttemptIdRef.current === queryAttemptId) {
        return;
      }

      setLoading(true);
      setAccessError(null);
      try {
        if (queryAttemptId) {
          // Attempt ID is present in URL: fetch server-recorded attempt
          const data = await getQuestData(testId, queryAttemptId, providedCode);
          if (!isMounted) return;

          rawQuestionsRef.current = data.questions;
          setTestTitle(data.testTitle);
          setAllowedModes(data.allowedModes);

          const serverMode = data.attempt?.mode || 'test';
          setActiveMode(serverMode);
          const resolvedAttemptId = data.attempt?.id || queryAttemptId;
          setCurrentAttemptId(resolvedAttemptId);
          currentAttemptIdRef.current = resolvedAttemptId;
          setShowModePicker(false);

          if (data.attempt?.startedAt) {
            setStartedAtTime(new Date(data.attempt.startedAt));
          }
          if (data.duration) {
            setTestDuration(data.duration);
          }
          if (typeof data.attempt?.totalTimeSeconds === 'number') {
            setTotalTimeSeconds(data.attempt.totalTimeSeconds);
          }
          if (typeof data.attempt?.resetCount === 'number') {
            setPerfectResetCount(data.attempt.resetCount);
          }
          if (data.attempt?.wrongByQuestion && typeof data.attempt.wrongByQuestion === 'object') {
            setWrongByQuestion(data.attempt.wrongByQuestion);
          }
          if (typeof data.attempt?.bestStreak === 'number') {
            setBestStreak(data.attempt.bestStreak);
          }

          if (data.attempt?.answers && typeof data.attempt.answers === 'object') {
            setAnswers(data.attempt.answers);
          }

          if (serverMode === 'train') {
            setQuestions([...data.questions]);
          } else {
            setQuestions(shuffleArray(data.questions));
          }
          setLoading(false);
        } else {
          // No attempt ID in URL: fetch metadata
          let data: any = null;
          let fetchAttempts = 0;
          while (fetchAttempts < 2 && !data) {
            try {
              fetchAttempts++;
              data = await getQuestData(testId, null, providedCode);
            } catch (fetchErr: any) {
              const msg = fetchErr?.message || '';
              const isNetworkIssue = /network|failed to fetch|fetch failed/i.test(msg);
              if (isNetworkIssue && fetchAttempts < 2) {
                await new Promise(r => setTimeout(r, 600));
                continue;
              }
              throw fetchErr;
            }
          }
          if (!isMounted) return;

          rawQuestionsRef.current = data.questions;
          setTestTitle(data.testTitle);
          const modes = (Array.isArray(data.allowedModes) && data.allowedModes.length > 0)
            ? data.allowedModes
            : ['test'];
          setAllowedModes(modes);

          if (modes.length === 1) {
            // Exactly 1 mode: auto-start attempt on server
            const targetMode: 'train' | 'test' | 'perfect' =
              modes[0] === 'train' ? 'train' : modes[0] === 'perfect' ? 'perfect' : 'test';

            let res: Response | null = null;
            let postAttempts = 0;
            while (postAttempts < 2 && !res) {
              try {
                postAttempts++;
                res = await fetch('/api/quest/start', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                  },
                  body: JSON.stringify({ testId, levelId: testId, mode: targetMode, code: providedCode })
                });
              } catch (postErr: any) {
                if (postAttempts < 2) {
                  await new Promise(r => setTimeout(r, 600));
                  continue;
                }
                throw postErr;
              }
            }

            if (!res) {
              throw new Error('Network error: Unable to contact server. Please retry.');
            }

            let startData: any = {};
            const contentType = res.headers.get('content-type') || '';
            if (contentType.includes('application/json')) {
              try {
                startData = await res.json();
              } catch {
                startData = {};
              }
            } else {
              const text = await res.text();
              const cleanMsg = text && !text.trim().startsWith('<') ? text : `Request failed with status ${res.status}`;
              throw new Error(cleanMsg);
            }

            if (!res.ok || !startData.success) {
              throw new Error(startData.error || `Server returned status ${res.status}`);
            }

            if (!isMounted) return;
            setActiveMode(targetMode);
            setCurrentAttemptId(startData.attemptId);
            currentAttemptIdRef.current = startData.attemptId;
            const startMoment = startData.attempt?.startedAt || startData.startedAt ? new Date(startData.attempt?.startedAt || startData.startedAt) : new Date();
            setStartedAtTime(startMoment);
            if (data.duration) {
              setTestDuration(data.duration);
            }
            setShowModePicker(false);
            if (targetMode === 'train') {
              setQuestions([...data.questions]);
            } else {
              setQuestions(shuffleArray(data.questions));
            }
            const codeParam = providedCode ? `&code=${encodeURIComponent(providedCode)}` : '';
            router.replace(`/quest/${encodeURIComponent(testId)}?attemptId=${startData.attemptId}${codeParam}`);
            setLoading(false);
          } else {
            // Dual-mode test: show mode picker
            setQuestions([...data.questions]);
            if (data.duration) {
              setTestDuration(data.duration);
            }
            setShowModePicker(true);
            setLoading(false);
          }
        }
      } catch (err: any) {
        if (!isMounted) return;
        console.error('Error initializing quest:', err);
        const errMsg = err?.message || 'Access Restricted';
        setAccessError(errMsg);
        setLoading(false);
      }
    }

    initQuest();

    return () => {
      isMounted = false;
    };
  }, [testId, queryAttemptId, providedCode, router, retryTrigger]);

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

      const res = await fetch('/api/quest/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          testId,
          levelId: testId,
          mode,
          code: providedCode,
          guestName,
          guestSessionId
        })
      });
      let data: any = {};
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        try {
          data = await res.json();
        } catch {
          data = {};
        }
      } else {
        const text = await res.text();
        const cleanMsg = text && !text.trim().startsWith('<') ? text : `Request failed with status ${res.status}`;
        throw new Error(cleanMsg);
      }

      if (!res.ok || !data.success) {
        if (data.code === 'GUEST_TEST_MODE_BLOCKED') {
          setAccessError(data.error || 'Chế độ Thi Thử (Test Mode) yêu cầu đăng nhập tài khoản chính thức.');
          setLoading(false);
          return;
        }
        if (data.code === 'PASSCODE_RATE_LIMITED') {
          setAccessError(data.error || 'Bạn đã nhập sai mã passcode quá nhiều lần. Vui lòng đợi.');
          setLoading(false);
          return;
        }
        throw new Error(data.error || `Server returned status ${res.status}`);
      }

      setActiveMode(mode);
      setCurrentAttemptId(data.attemptId);
      currentAttemptIdRef.current = data.attemptId;
      const startMoment = data.attempt?.startedAt || data.startedAt ? new Date(data.attempt?.startedAt || data.startedAt) : new Date();
      setStartedAtTime(startMoment);
      if (data.duration) {
        setTestDuration(data.duration);
      }
      completedAttemptRef.current = null;
      lastSavedAnswersRef.current = '';
      setShowModePicker(false);
      setShowGuestModal(false);
      const sourceQuestions = rawQuestionsRef.current.length > 0 ? rawQuestionsRef.current : questions;
      if (mode === 'test') {
        setQuestions(shuffleArray(sourceQuestions));
      } else {
        setQuestions([...sourceQuestions]);
      }
      const codeParam = providedCode ? `&code=${encodeURIComponent(providedCode)}` : '';
      router.replace(`/quest/${encodeURIComponent(testId)}?attemptId=${data.attemptId}${codeParam}`);
      setLoading(false);
    } catch (err: any) {
      console.error('Error selecting mode:', err);
      setAccessError(err.message || 'Could not start quest attempt');
      setLoading(false);
    }
  };

  const handleGuestNameSubmit = (name: string) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('questify_guest_name', name);
    }
    setShowGuestModal(false);
    const targetMode = pendingModeRef.current || 'train';
    handleSelectMode(targetMode, name);
  };

  const handleAnswerChange = (val: unknown) => {
    const currentQ = questions[currentIndex];
    if (currentQ) {
      setAnswers(prev => ({ ...prev, [currentQ.id]: val }));
    }
  };

  // Debounced auto-save of intermediate answers to server-recorded attempt
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSavedAnswersRef = useRef<string>('');
  const completedAttemptRef = useRef<string | null>(null);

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
  }, [answers, currentAttemptId, trainFinished]);

  // Stopwatch timer for Train and Perfect mode (runs continuously across resets)
  useEffect(() => {
    if (loading || trainFinished || (activeMode !== 'train' && activeMode !== 'perfect')) return;

    const timer = setInterval(() => {
      setTotalTimeSeconds(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, trainFinished, activeMode]);

  // Autosave intermediate answers for in-progress attempts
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
  }, [answers, currentAttemptId, trainFinished]);

  // Mark attempt as completed on server when train or perfect mode finishes (guarded to run only once per attempt)
  useEffect(() => {
    if (!trainFinished || !currentAttemptId || (activeMode !== 'train' && activeMode !== 'perfect')) return;
    if (completedAttemptRef.current === currentAttemptId) return;
    completedAttemptRef.current = currentAttemptId;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    const totalQuestions = displayedQuestions.length;
    const correctCount = Object.values(evaluations).filter(e => e.correct).length;
    const firstTryCorrectCount = Object.values(firstTryResults).filter(v => v === true).length;
    const firstTryIncorrectCount = Object.values(firstTryResults).filter(v => v === false).length;

    const payload: Record<string, any> = {
      status: 'completed',
      answers,
      totalTimeSeconds
    };

    if (activeMode === 'train') {
      payload.finalScore = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
      payload.bestStreak = bestStreak || correctCount;
      payload.firstTryCorrect = firstTryCorrectCount;
      payload.firstTryIncorrect = firstTryIncorrectCount;
    } else if (activeMode === 'perfect') {
      payload.finalScore = 100;
      payload.resetCount = perfectResetCount;
      payload.wrongByQuestion = wrongByQuestion;
    }

    fetch(`/api/quest/attempts/${encodeURIComponent(currentAttemptId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(res => {
        if (res.ok) {
          lastSavedAnswersRef.current = JSON.stringify(answers);
        }
      })
      .catch(err => {
        console.error('Failed to mark attempt as completed:', err);
      });
  }, [trainFinished, currentAttemptId, activeMode, answers, evaluations, firstTryResults, bestStreak, totalTimeSeconds, perfectResetCount, wrongByQuestion, displayedQuestions.length]);

  const isAnswered = useCallback((qId: string) => {
    const q = displayedQuestions.find(item => item.id === qId);
    if (!q) return false;
    return isAnswerComplete(q, answers[qId]);
  }, [displayedQuestions, answers]);

  const handleCheckAnswer = useCallback(async () => {
    const currentQ = displayedQuestions[currentIndex];
    if (!currentQ || !currentAttemptId) return;

    const submittedAns = answers[currentQ.id];

    // GUARD: Block check answer if answer is incomplete or missing in Train / Perfect mode
    if (!isAnswerComplete(currentQ, submittedAns)) {
      return;
    }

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
  }, [currentIndex, displayedQuestions, testId, answers, currentAttemptId, activeMode]);

  const handleNext = useCallback(() => {
    if (activeMode === 'train') {
      const currentQ = displayedQuestions[currentIndex];
      const currentEval = currentQ ? evaluations[currentQ.id] : null;

      // If not yet evaluated in train mode, check it first
      if (!currentEval) {
        if (!currentQ || !isAnswerComplete(currentQ, answers[currentQ.id])) {
          return;
        }
        handleCheckAnswer();
        return;
      }
      // If already evaluated and at the end of practice, finish
      if (currentIndex === displayedQuestions.length - 1) {
        setTrainFinished(true);
        return;
      }
    }

    if (activeMode === 'perfect') {
      const currentQ = displayedQuestions[currentIndex];
      const currentEval = currentQ ? evaluations[currentQ.id] : null;

      // If not yet evaluated in perfect mode, check it first
      if (!currentEval) {
        if (!currentQ || !isAnswerComplete(currentQ, answers[currentQ.id])) {
          return;
        }
        handleCheckAnswer();
        return;
      }

      // If answer is incorrect, reset question set & answers, keep timer running
      if (currentEval.correct === false) {
        setStreak(0);
        setAnswers({});
        setEvaluations({});
        setCurrentIndex(0);
        setPerfectResetCount(prev => prev + 1);
        setQuestions(shuffleQuestionsAndOptions(rawQuestionsRef.current.length > 0 ? rawQuestionsRef.current : questions));
        return;
      }

      // If correct and at the end of quest, finish
      if (currentIndex === displayedQuestions.length - 1) {
        setTrainFinished(true);
        return;
      }
    }

    setCurrentIndex(prev => prev < displayedQuestions.length - 1 ? prev + 1 : prev);
  }, [activeMode, currentIndex, evaluations, handleCheckAnswer, displayedQuestions, answers, questions]);

  const handlePrev = useCallback(() => {
    setCurrentIndex(prev => prev > 0 ? prev - 1 : prev);
  }, []);

  const handleSubmit = useCallback(async () => {
    setShowModal(false);
    setSubmitting(true);
    setSubmitError(null);
    setCompletedAtTime(new Date());
    try {
      const effectiveTotalTime = questTimer.totalTimeSeconds || totalTimeSeconds;
      const response = await fetch('/api/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testId,
          answers,
          attemptId: currentAttemptId,
          totalTimeSeconds: effectiveTotalTime
        })
      });
      
      let resultData: any = {};
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        resultData = await response.json();
      } else {
        const text = await response.text();
        const cleanMsg = text && !text.trim().startsWith('<') ? text : `Server returned status ${response.status}`;
        throw new Error(cleanMsg);
      }

      if (!response.ok || !resultData.success) {
        throw new Error(resultData.error || 'Failed to submit quest. Please try again.');
      }
      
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
  }, [testId, answers, currentAttemptId, questTimer.totalTimeSeconds, totalTimeSeconds, router]);

  useEffect(() => {
    handleSubmitRef.current = handleSubmit;
  }, [handleSubmit]);

  const requestSubmit = useCallback(() => {
    setShowModal(true);
  }, []);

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
  }, [questions]);

  const handleRestartPractice = async () => {
    try {
      setLoading(true);
      const targetMode = activeMode || 'train';
      const res = await fetch('/api/quest/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testId, levelId: testId, mode: targetMode, code: providedCode })
      });
      let data: any = {};
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        const cleanMsg = text && !text.trim().startsWith('<') ? text : `Server returned status ${res.status}`;
        throw new Error(cleanMsg);
      }

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to start new attempt');
      }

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
      setCurrentAttemptId(data.attemptId);
      currentAttemptIdRef.current = data.attemptId;
      completedAttemptRef.current = null;
      lastSavedAnswersRef.current = '';
      setActiveMode(targetMode);
      if (rawQuestionsRef.current.length > 0) {
        setQuestions(targetMode === 'train' ? [...rawQuestionsRef.current] : shuffleArray(rawQuestionsRef.current));
      }
      const codeParam = providedCode ? `&code=${encodeURIComponent(providedCode)}` : '';
      router.replace(`/quest/${encodeURIComponent(testId)}?attemptId=${data.attemptId}${codeParam}`);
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
      const res = await fetch('/api/quest/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testId, levelId: testId, mode: 'test', code: providedCode })
      });
      let data: any = {};
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        const cleanMsg = text && !text.trim().startsWith('<') ? text : `Server returned status ${res.status}`;
        throw new Error(cleanMsg);
      }

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to start graded test attempt');
      }

      setAnswers({});
      setEvaluations({});
      setCurrentIndex(0);
      setTrainFinished(false);
      setCurrentAttemptId(data.attemptId);
      currentAttemptIdRef.current = data.attemptId;
      completedAttemptRef.current = null;
      lastSavedAnswersRef.current = '';
      setActiveMode('test');
      if (rawQuestionsRef.current.length > 0) {
        setQuestions(shuffleArray(rawQuestionsRef.current));
      }
      const codeParam = providedCode ? `&code=${encodeURIComponent(providedCode)}` : '';
      router.replace(`/quest/${encodeURIComponent(testId)}?attemptId=${data.attemptId}${codeParam}`);
    } catch (err: any) {
      console.error('Error starting graded test:', err);
      setAccessError(err.message || 'Could not start graded test.');
    } finally {
      setLoading(false);
    }
  };

  // Keyboard navigation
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
  }, [currentIndex, displayedQuestions.length, questions.length, loading, submitting, showModal, showModePicker, trainFinished, activeMode, handlePrev, handleNext, requestSubmit]);

  return {
    questions: displayedQuestions,
    rawQuestions: questions,
    perfectResetCount,
    testTitle,
    allowedModes,
    activeMode,
    currentAttemptId,
    currentIndex,
    setCurrentIndex,
    answers,
    loading,
    accessError,
    submitting,
    submitError,
    showModal,
    setShowModal,
    showModePicker,
    showGuestModal,
    setShowGuestModal,
    handleGuestNameSubmit,
    evaluations,
    isCheckingSingle,
    trainFinished,
    streak,
    bestStreak,
    firstTryResults,
    wrongByQuestion,
    totalTimeSeconds,
    setTrainFinished,
    handleSelectMode,
    handleAnswerChange,
    isAnswered,
    handleCheckAnswer,
    handleNext,
    handlePrev,
    handleSubmit,
    requestSubmit,
    handleRestartPractice,
    handlePracticeWrongOnly,
    handleStartGradedTestFromTrain,
    flagged,
    toggleFlag,
    retryInitQuest,
    timerFormattedTime: questTimer.formattedTime,
    timerIsUnderTwoMinutes: questTimer.isUnderTwoMinutes,
    timerIsExpired: questTimer.isExpired,
    startedAtTime,
    completedAtTime
  };
}
