// app/quest/[testId]/page.tsx — Concise quest runner page composing modular quest components
'use client';

import { use, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useQuizEngine } from '@/hooks/useQuizEngine';

import { QuestModeViews } from '@/components/quest/QuestModeViews';
import { QuestSubmitModal } from '@/components/quest/QuestSubmitModal';
import { QuestSidebar } from '@/components/quest/QuestSidebar';
import { GuestNameModal } from '@/components/quest/GuestNameModal';
import { StreakFloatUp } from '@/components/quest/StreakFloatUp';
import { QuestCompletedAttemptView } from '@/components/quest/QuestCompletedAttemptView';
import { QuestAccessErrorView } from '@/components/quest/QuestAccessErrorView';
import { QuestEmptyView } from '@/components/quest/QuestEmptyView';
import { QuestHeader } from '@/components/quest/QuestHeader';
import { QuestQuestionCard } from '@/components/quest/QuestQuestionCard';
import { QuestBottomBar } from '@/components/quest/QuestBottomBar';
import { QuestSubmittingOverlay } from '@/components/quest/QuestSubmittingOverlay';

export default function QuestLevelPage({ params }: { params: Promise<{ testId: string }> }) {
  const { testId } = use(params);
  const searchParams = useSearchParams();
  const queryAttemptId = searchParams.get('attemptId');
  const queryMode = searchParams.get('mode');
  const code = searchParams.get('code');
  const preview = searchParams.get('preview');
  const { t } = useLanguage();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [showFloatUp, setShowFloatUp] = useState(false);
  const [floatUpTriggerKey, setFloatUpTriggerKey] = useState<number>(0);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Restore font size from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('quest_font_size');
      if (saved === 'sm' || saved === 'md' || saved === 'lg') {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setFontSize(saved);
      }
    } catch (_) {}
  }, []);

  // Listen to browser fullscreen change
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleCycleFontSize = () => {
    setFontSize((prev) => {
      const next = prev === 'sm' ? 'md' : prev === 'md' ? 'lg' : 'sm';
      try {
        localStorage.setItem('quest_font_size', next);
      } catch (_) {}
      return next;
    });
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch (err) {
      console.error('Fullscreen toggle error:', err);
    }
  };

  const engine = useQuizEngine(testId, queryAttemptId, code, preview, queryMode);
  const { data: session } = useSession();
  const userName = session?.user?.name || (session?.user as any)?.username || session?.user?.email || null;

  const currentQ = engine.questions[engine.currentIndex];
  const currentQId = currentQ?.id;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setImgLoaded(false);
  }, [currentQId]);

  const activeEval = currentQId ? engine.evaluations[currentQId] : null;
  useEffect(() => {
    if (activeEval && activeEval.correct) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowFloatUp(true);
      setFloatUpTriggerKey(Date.now());
    } else {
      setShowFloatUp(false);
    }
  }, [activeEval]);

  if (engine.loading) {
    return (
      <div className="w-full max-w-5xl mx-auto self-center flex items-center justify-center flex-1">
        <div className="text-primary font-black animate-pulse text-xl">{t('questRunner.initializing')}</div>
      </div>
    );
  }

  if (engine.isCompletedAttempt) {
    return (
      <QuestCompletedAttemptView
        testId={testId}
        testTitle={engine.testTitle}
        resultId={engine.completedResultId}
        attemptId={engine.completedAttemptId}
      />
    );
  }

  if (engine.accessError) {
    return <QuestAccessErrorView testId={testId} code={code} accessError={engine.accessError} onRetry={engine.retryInitQuest} />;
  }

  if (engine.questions.length === 0) {
    return <QuestEmptyView />;
  }

  if (engine.showModePicker || (engine.trainFinished && (engine.activeMode === 'train' || engine.activeMode === 'perfect'))) {
    return (
      <QuestModeViews
        testId={testId}
        testTitle={engine.testTitle}
        allowedModes={engine.allowedModes}
        activeMode={engine.activeMode}
        showModePicker={engine.showModePicker}
        trainFinished={engine.trainFinished}
        questions={engine.questions}
        evaluations={engine.evaluations}
        firstTryResults={engine.firstTryResults}
        bestStreak={engine.bestStreak}
        totalTimeSeconds={engine.totalTimeSeconds}
        perfectResetCount={engine.perfectResetCount}
        wrongByQuestion={engine.wrongByQuestion}
        userName={userName}
        startedAtTime={engine.startedAtTime}
        completedAtTime={engine.completedAtTime}
        onSelectMode={engine.handleSelectMode}
        onRestartPractice={engine.handleRestartPractice}
        onPracticeWrongOnly={engine.handlePracticeWrongOnly}
      />
    );
  }

  const currentEvalItem = currentQ ? engine.evaluations[currentQ.id] : null;
  const hasAnsweredCurrent = currentQ ? engine.isAnswered(currentQ.id) : false;

  const unansweredIndices = engine.questions
    .map((q, idx) => ({ idx, answered: engine.isAnswered(q.id) }))
    .filter(item => !item.answered)
    .map(item => item.idx);

  return (
    <div className="w-full max-w-5xl mx-auto self-center flex flex-col relative" id="quest-runner-container">
      <StreakFloatUp
        show={showFloatUp}
        streak={engine.streak}
        points={10}
        triggerKey={floatUpTriggerKey}
        onAnimationEnd={() => setShowFloatUp(false)}
      />

      <QuestHeader
        testId={testId}
        testTitle={engine.testTitle}
        activeMode={engine.activeMode}
        currentIndex={engine.currentIndex}
        totalQuestions={engine.questions.length}
        category={currentQ?.category}
        streak={engine.streak}
        perfectResetCount={engine.perfectResetCount}
        timerFormattedTime={engine.timerFormattedTime}
        timerSecondsRemaining={engine.timerSecondsRemaining}
        timerSecondsElapsed={engine.timerSecondsElapsed}
        timerTotalDurationSeconds={engine.timerTotalDurationSeconds}
        timerIsUnderTwoMinutes={engine.timerIsUnderTwoMinutes}
        timerIsExpired={engine.timerIsExpired}
        isPreview={engine.isPreview}
        fontSize={fontSize}
        onCycleFontSize={handleCycleFontSize}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onOpenSidebar={() => setIsSidebarOpen(true)}
      />

      <main className="flex-1 flex flex-col">
        <QuestQuestionCard
          currentQ={currentQ}
          activeMode={engine.activeMode}
          answer={engine.answers[currentQ.id]}
          currentEval={currentEvalItem}
          isFlagged={Boolean(engine.flagged[currentQ.id])}
          submitting={engine.submitting}
          streak={engine.streak}
          imgLoaded={imgLoaded}
          fontSize={fontSize}
          onSetImgLoaded={setImgLoaded}
          onToggleFlag={engine.toggleFlag}
          onAnswerChange={engine.handleAnswerChange}
        />
      </main>

      <div className="h-32 shrink-0" />

      <QuestBottomBar
        activeMode={engine.activeMode}
        currentIndex={engine.currentIndex}
        totalQuestions={engine.questions.length}
        currentEval={currentEvalItem}
        hasAnsweredCurrent={hasAnsweredCurrent}
        isCheckingSingle={engine.isCheckingSingle}
        submitting={engine.submitting}
        submitError={engine.submitError}
        onPrev={engine.handlePrev}
        onNext={engine.handleNext}
        onCheckAnswer={engine.handleCheckAnswer}
        onRequestSubmit={engine.requestSubmit}
      />

      <QuestSubmitModal
        isOpen={engine.showModal}
        onClose={() => engine.setShowModal(false)}
        onSubmit={engine.handleSubmit}
        submitting={engine.submitting}
        totalQuestions={engine.questions.length}
        unansweredIndices={unansweredIndices}
        onSelectQuestion={(idx) => engine.setCurrentIndex(idx)}
      />

      <GuestNameModal
        isOpen={engine.showGuestModal}
        testTitle={engine.testTitle || 'Questify'}
        onConfirm={engine.handleGuestNameSubmit}
        onClose={() => engine.setShowGuestModal(false)}
      />

      {engine.activeMode !== 'perfect' && (
        <QuestSidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          questions={engine.questions}
          currentIndex={engine.currentIndex}
          answers={engine.answers}
          flagged={engine.flagged}
          onSelect={(idx) => engine.setCurrentIndex(idx)}
          t={t}
        />
      )}

      <QuestSubmittingOverlay submitting={engine.submitting} />
    </div>
  );
}
