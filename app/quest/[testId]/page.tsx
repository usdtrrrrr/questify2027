'use client';

import { use } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AnswerInput } from '@/components/AnswerInput';
import { useQuizEngine } from '@/hooks/useQuizEngine';
import { QuestModePicker } from '@/components/quest/QuestModePicker';
import { TrainModeResult } from '@/components/quest/TrainModeResult';
import { PerfectModeResult } from '@/components/quest/PerfectModeResult';
import { QuestSubmitModal } from '@/components/quest/QuestSubmitModal';
import { QuestSidebar } from '@/components/quest/QuestSidebar';
import { QuestTimer } from '@/components/quest/QuestTimer';
import { GuestNameModal } from '@/components/quest/GuestNameModal';
import { useSession } from 'next-auth/react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { 
  BookOpen, 
  Award, 
  Lightbulb, 
  ArrowRight, 
  Check,
  Loader2,
  Lock,
  Menu,
  Flag,
  Zap,
  RefreshCw,
  WifiOff,
  RotateCcw,
  Flame
} from 'lucide-react';
import { StreakFloatUp } from '@/components/quest/StreakFloatUp';
import { useState, useEffect } from 'react';

export default function QuestLevelPage({ params }: { params: Promise<{ testId: string }> }) {
  const { testId } = use(params);
  const searchParams = useSearchParams();
  const queryAttemptId = searchParams.get('attemptId');
  const code = searchParams.get('code');
  const { t } = useLanguage();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [showFloatUp, setShowFloatUp] = useState(false);
  const [floatUpTriggerKey, setFloatUpTriggerKey] = useState<number>(0);

  const {
    questions,
    testTitle,
    allowedModes,
    activeMode,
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
    streak,
    bestStreak,
    firstTryResults,
    wrongByQuestion,
    totalTimeSeconds,
    perfectResetCount,
    trainFinished,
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
    timerFormattedTime,
    timerIsUnderTwoMinutes,
    timerIsExpired,
    startedAtTime,
    completedAtTime
  } = useQuizEngine(testId, queryAttemptId, code);

  const { data: session } = useSession();
  const userName = session?.user?.name || (session?.user as any)?.username || session?.user?.email || null;

  const currentQId = questions[currentIndex]?.id;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setImgLoaded(false);
  }, [currentQId]);

  const activeEval = currentQId ? evaluations[currentQId] : null;
  useEffect(() => {
    if (activeEval && activeEval.correct) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowFloatUp(true);
      setFloatUpTriggerKey(Date.now());
    } else {
      setShowFloatUp(false);
    }
  }, [activeEval]);

  if (loading) {
    return (
      <div className="w-full max-w-5xl mx-auto self-center flex items-center justify-center flex-1">
        <div className="text-primary font-black animate-pulse text-xl">{t('questRunner.initializing')}</div>
      </div>
    );
  }

  if (accessError) {
    const isLoginError = accessError.toLowerCase().includes('sign in') || accessError.toLowerCase().includes('log in');
    const isNetworkError = /network|failed to fetch|fetch failed/i.test(accessError);

    return (
      <div className="w-full max-w-4xl mx-auto self-center flex flex-col" id="access-restricted-container">
        <div className="p-8 text-center bg-white rounded-3xl border border-slate-200/90 shadow-xs" id="access-restricted-card">
          <div className="w-16 h-16 bg-danger/10 text-danger rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl font-black">
            {isNetworkError ? <WifiOff className="w-8 h-8 text-danger" /> : <Lock className="w-8 h-8 text-danger" />}
          </div>
          <h2 className="text-2xl font-black text-ink mb-2" id="access-restricted-heading">
            {isNetworkError
              ? t('questRunner.networkError')
              : isLoginError
              ? t('questRunner.authRequired')
              : t('questRunner.accessRestricted')}
          </h2>
          <p className="text-slate-600 font-medium max-w-md mx-auto mb-6" id="access-restricted-reason">
            {accessError.replace(/^Error:\s*/, '')}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            {isNetworkError && (
              <button
                type="button"
                onClick={retryInitQuest}
                className="flex items-center gap-2 px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-colors shadow-md cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                {t('questRunner.retryBtn')}
              </button>
            )}
            {isLoginError && (
              <Link
                href={`/signin?callbackUrl=${encodeURIComponent(`/quest/${testId}${code ? `?code=${code}` : ''}`)}`}
                id="access-restricted-signin-btn"
                className="px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-colors shadow-md"
              >
                {t('nav.signIn')}
              </Link>
            )}
            <Link
              href="/quests"
              id="access-restricted-back-btn"
              className="px-6 py-3 bg-primary/10 text-primary font-bold rounded-xl hover:bg-primary/20 transition-colors"
            >
              ← {t('questRunner.backToQuests')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="w-full max-w-4xl mx-auto self-center flex flex-col">
        <div className="p-8 text-center bg-white rounded-3xl border border-slate-200/90 shadow-xs">
          <p className="text-slate-600 font-medium">{t('quests.noTestsFound')}</p>
        </div>
        <Link href="/quests" className="mt-8 self-center px-6 py-3 bg-primary/10 text-primary font-bold rounded-xl hover:bg-primary/20 transition-colors">
          ← {t('questRunner.backToQuests')}
        </Link>
      </div>
    );
  }

  if (showModePicker && allowedModes.length > 1) {
    return (
      <QuestModePicker
        testId={testId}
        testTitle={testTitle}
        allowedModes={allowedModes}
        onSelectMode={handleSelectMode}
      />
    );
  }

  if (activeMode === 'train' && trainFinished) {
    return (
      <TrainModeResult
        testId={testId}
        testTitle={testTitle}
        questions={questions}
        evaluations={evaluations}
        firstTryResults={firstTryResults}
        bestStreak={bestStreak}
        totalTimeSeconds={totalTimeSeconds}
        userName={userName}
        startedAt={startedAtTime}
        completedAt={completedAtTime}
        onRestartAll={handleRestartPractice}
        onPracticeWrongOnly={handlePracticeWrongOnly}
      />
    );
  }

  if (activeMode === 'perfect' && trainFinished) {
    return (
      <PerfectModeResult
        testId={testId}
        testTitle={testTitle}
        questions={questions}
        totalTimeSeconds={totalTimeSeconds}
        resetCount={perfectResetCount}
        wrongByQuestion={wrongByQuestion}
        userName={userName}
        startedAt={startedAtTime}
        completedAt={completedAtTime}
        onRetryToBeatRecord={handleRestartPractice}
      />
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

  return (
    <div className="w-full max-w-5xl mx-auto self-center flex flex-col relative" id="quest-runner-container">
      <StreakFloatUp
        show={showFloatUp}
        streak={streak}
        points={10}
        triggerKey={floatUpTriggerKey}
        onAnimationEnd={() => setShowFloatUp(false)}
      />
      <header className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <Link href="/quests" className="text-xs font-bold text-primary hover:text-primary transition-colors flex items-center gap-1" id="exit-quest-btn">
            ← {t('questRunner.backToQuests')}
          </Link>
          <div className="flex items-center gap-2">
            {activeMode === 'train' ? (
              <span className="px-2.5 py-0.5 bg-primary/10 border border-primary/20 text-primary text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1" id="train-mode-pill">
                <BookOpen className="w-3 h-3" /> {t('questRunner.modeTrainBadge')}
              </span>
            ) : activeMode === 'perfect' ? (
              <span className="px-2.5 py-0.5 bg-warning/10 border border-warning/20 text-warning-foreground text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1" id="perfect-mode-pill">
                <Zap className="w-3 h-3" /> {t('quests.perfectModeBadge') || 'Chế độ Hoàn Hảo'}
              </span>
            ) : (
              <span className="px-2.5 py-0.5 bg-accent/10 border border-accent/20 text-accent text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1" id="test-mode-pill">
                <Award className="w-3 h-3" /> {t('questRunner.modeTestBadge')}
              </span>
            )}
            {activeMode && (
              <QuestTimer
                formattedTime={timerFormattedTime}
                mode={activeMode}
                isUnderTwoMinutes={timerIsUnderTwoMinutes}
                isExpired={timerIsExpired}
              />
            )}
            {activeMode === 'perfect' && perfectResetCount > 0 && (
              <span
                id="perfect-reset-badge"
                className="px-2 py-0.5 bg-rose-100 text-rose-700 border border-rose-300 rounded-full text-[11px] font-bold tracking-tight shadow-xs animate-in zoom-in-75"
              >
                Reset: x{perfectResetCount}
              </span>
            )}
            {streak > 0 && (activeMode === 'train' || activeMode === 'perfect') && (
              <div
                id="runner-streak-badge"
                className={`px-2.5 py-0.5 rounded-full text-xs font-black flex items-center gap-1.5 transition-all animate-in zoom-in-75 ${
                  streak >= 4
                    ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/30 animate-pulse'
                    : streak >= 2
                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
                title={`${streak} câu đúng liên tiếp`}
              >
                <span>🔥</span>
                <span>x{streak}</span>
                {streak >= 3 && (
                  <span className="text-[10px] tracking-wide font-extrabold uppercase">Streak</span>
                )}
              </div>
            )}
            <div className="text-xs font-bold text-primary/40 uppercase tracking-wider">
              TEST: {testId}
            </div>
            {activeMode !== 'perfect' && (
              <button 
                onClick={() => setIsSidebarOpen(true)}
                className="ml-2 p-1.5 rounded-lg bg-primary/5 text-primary hover:bg-primary/10 transition-colors"
                title={t('quests.tableOfContents') || 'Table of Contents'}
                id="quest-toc-btn"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
        
        <div className="flex items-end justify-between mb-3">
          <h2 className="text-2xl font-black text-ink">
            {t('questRunner.questionNum').replace('{current}', String(currentIndex + 1)).replace('{total}', String(questions.length))}
          </h2>
          {currentQ.category && (
            <span className="px-3 py-1 bg-primary/10 text-primary text-[10px] font-bold rounded-full uppercase tracking-tighter">
              {currentQ.category}
            </span>
          )}
        </div>
        
        {/* Progress Bar */}
        <div className="w-full h-2 bg-primary/10 rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary transition-all duration-300 ease-out" 
            style={{ width: `${progressPercent}%` }} 
          />
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        <div className="bg-white p-6 sm:p-8 md:p-10 lg:p-12 rounded-3xl border border-slate-200/90 flex flex-col shadow-xs">
          <div className="flex items-start justify-between gap-4 mb-8">
            <h3 className="text-2xl lg:text-3xl font-black text-ink whitespace-pre-wrap leading-tight flex-1">
              {currentQ.question_text}
            </h3>
            {activeMode !== 'perfect' && (
              <button
                onClick={() => toggleFlag(currentQ.id)}
                className={`p-2 rounded-xl border flex-shrink-0 transition-colors ${
                  flagged[currentQ.id] 
                    ? 'bg-warning/20 border-warning text-warning-foreground' 
                    : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-warning/10 hover:border-warning/30 hover:text-warning-foreground'
                }`}
                title={t('quests.flagForReview') || 'Flag for review'}
                id="quest-flag-btn"
              >
                <Flag className={`w-5 h-5 ${flagged[currentQ.id] ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>
          
          {currentQ.image_url && 
           !['hotspot', 'svg_coloring', 'coloring', 'target_identification'].includes(currentQ.question_type) && (
            <div className="mb-8 rounded-xl overflow-hidden border-2 border-primary/10 bg-slate-50 flex justify-center p-2">
              <div className="relative min-h-[200px] w-full flex items-center justify-center">
                {!imgLoaded && (
                  <div className="absolute inset-0 bg-slate-100 animate-pulse rounded-xl" />
                )}
                <img 
                  src={currentQ.image_url} 
                  alt="Question visual reference" 
                  onLoad={() => setImgLoaded(true)}
                  className={`max-h-64 object-contain rounded-lg transition-opacity duration-300 ${
                    imgLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </div>
            </div>
          )}
          {activeMode === 'perfect' && currentEval && !currentEval.correct && (
            <div
              id="perfect-mode-reset-banner"
              className="mt-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800 font-bold flex items-center gap-2.5 animate-in fade-in"
            >
              <RotateCcw className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{t('quests.perfectResetNotice')}</span>
            </div>
          )}

          <div>
            <AnswerInput 
              question={currentQ} 
              value={answers[currentQ.id]} 
              onChange={handleAnswerChange} 
              evaluation={(activeMode === 'train' || activeMode === 'perfect') ? currentEval : null}
              disabled={((activeMode === 'train' || activeMode === 'perfect') && Boolean(currentEval)) || submitting}
            />
          </div>

          {/* Compact Train/Perfect Mode Explanation Strip */}
          {(activeMode === 'train' || activeMode === 'perfect') && currentEval && (
            <div 
              id={`train-explanation-strip-${currentQ.id}`}
              className="mt-4 p-3.5 sm:p-4 rounded-xl bg-slate-50 border border-slate-200/90 text-xs sm:text-sm text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-1"
            >
              <div className="flex items-start sm:items-center gap-2.5 flex-1 min-w-0">
                <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5 sm:mt-0" />
                <span className="leading-relaxed whitespace-pre-line text-slate-700">
                  {currentEval.explanation || (currentEval.correct ? t('questRunner.correctFeedback') : t('questRunner.incorrectFeedback'))}
                </span>
              </div>
              <div className="shrink-0 flex items-center gap-2 self-end sm:self-center">
                {currentEval.correct && streak >= 2 && (
                  <span
                    id="explanation-streak-badge"
                    className={`px-2.5 py-1 text-[11px] font-black rounded-lg flex items-center gap-1 animate-in zoom-in-90 ${
                      streak >= 4
                        ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-xs'
                        : 'bg-amber-500/10 text-amber-600 border border-amber-500/30'
                    }`}
                  >
                    <span>🔥</span>
                    <span>x{streak}</span>
                  </span>
                )}
                <span className={`px-2.5 py-1 text-[11px] font-black rounded-lg ${
                  currentEval.correct 
                    ? 'bg-success/10 text-success border border-success/30' 
                    : 'bg-slate-200 text-slate-700'
                }`}>
                  {currentEval.correct ? '+10 pts' : '0 pts'}
                </span>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Spacer so content doesn't get hidden under the fixed bar */}
      <div className="h-32 shrink-0"></div>

      <div className="fixed bottom-0 inset-x-0 bg-slate-50/80 backdrop-blur-lg border-t-2 border-primary/10 p-4 sm:p-6 z-50 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.05)]">
        <div className="w-full max-w-5xl mx-auto flex items-center justify-between">
          {activeMode !== 'perfect' ? (
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              id="runner-prev-btn"
              className={`px-6 py-4 font-black rounded-2xl transition-all ${
                currentIndex === 0 
                  ? 'text-primary/40 bg-transparent cursor-not-allowed opacity-50' 
                  : 'text-primary bg-primary/10 hover:bg-primary/20 cursor-pointer'
              }`}
            >
              ← {t('questRunner.prevQuestionBtn')}
            </button>
          ) : (
            <div className="w-1" />
          )}
          
          {activeMode === 'train' || activeMode === 'perfect' ? (
            /* Train/Perfect Mode Action Buttons */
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
                      : 'bg-primary hover:bg-primary/90 text-white shadow-primary/30 cursor-pointer'
                  }`}
                >
                  <span>{t('questRunner.checkAnswerBtn')}</span>
                  {isCheckingSingle ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Check className="w-5 h-5" />
                  )}
                </button>
              ) : isLast ? (
                <button
                  type="button"
                  id={activeMode === 'perfect' && !currentEval.correct ? 'perfect-reset-btn' : 'train-finish-btn'}
                  onClick={() => handleNext()}
                  className={`px-8 py-4 ${activeMode === 'perfect' && !currentEval.correct ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-300' : 'bg-success hover:bg-success/90 shadow-success/30'} text-white font-black rounded-2xl transition-colors shadow-lg flex items-center gap-2 cursor-pointer`}
                >
                  {activeMode === 'perfect' && !currentEval.correct ? (
                    <>
                      <RotateCcw className="w-5 h-5" />
                      <span>{t('quests.resetToStart')}</span>
                    </>
                  ) : (
                    <span>{t('questRunner.finishPracticeBtn')}</span>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  id={activeMode === 'perfect' && !currentEval.correct ? 'perfect-reset-btn' : 'train-next-btn'}
                  onClick={handleNext}
                  className={`px-8 py-4 ${activeMode === 'perfect' && !currentEval.correct ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-300' : 'bg-primary hover:bg-primary/90 shadow-primary/30'} text-white font-black rounded-2xl transition-colors shadow-lg flex items-center gap-2 cursor-pointer`}
                >
                  {activeMode === 'perfect' && !currentEval.correct ? (
                    <>
                      <RotateCcw className="w-5 h-5" />
                      <span>{t('quests.resetToStart')}</span>
                    </>
                  ) : (
                    <>
                      <span>{t('questRunner.nextQuestionBtn')}</span>
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>
              )}
            </div>
          ) : (
            /* Test Mode Action Buttons */
            isLast ? (
              <div className="flex flex-col items-end gap-2">
                {submitError && <span className="text-danger font-bold text-sm bg-danger/10 px-3 py-1 rounded-lg absolute -top-10">{submitError}</span>}
                <button
                  onClick={requestSubmit}
                  disabled={submitting}
                  id="test-submit-btn"
                  className="px-8 py-4 bg-accent text-ink font-black rounded-2xl hover:bg-accent/90 transition-colors shadow-lg flex items-center gap-2 cursor-pointer"
                >
                  {submitting ? t('questRunner.submittingBtn') : t('questRunner.submitOfficialBtn')} <Zap className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleNext}
                id="test-next-btn"
                className="px-8 py-4 bg-primary text-white font-black rounded-2xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/30 flex items-center gap-2 cursor-pointer"
              >
                {t('questRunner.nextQuestionBtn')} <span className="text-xl">→</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Confirmation Modal for Test Mode */}
      <QuestSubmitModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleSubmit}
        submitting={submitting}
        totalQuestions={questions.length}
        unansweredIndices={unansweredIndices}
        onSelectQuestion={(idx) => setCurrentIndex(idx)}
      />

      {/* Guest Name Identification Modal */}
      <GuestNameModal
        isOpen={showGuestModal}
        testTitle={testTitle || 'Questify'}
        onConfirm={handleGuestNameSubmit}
        onClose={() => setShowGuestModal(false)}
      />

      {/* Table of Contents Sidebar (Train & Test modes only) */}
      {activeMode !== 'perfect' && (
        <QuestSidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          questions={questions}
          currentIndex={currentIndex}
          answers={answers}
          flagged={flagged}
          onSelect={(idx) => setCurrentIndex(idx)}
          t={t}
        />
      )}

      {submitting && (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-4 bg-ink/60 backdrop-blur-sm" id="quest-submitting-overlay">
          <div className="w-12 h-12 rounded-full border-4 border-white/30 border-t-white animate-spin" />
          <p className="text-white font-bold text-sm">{t('questRunner.submittingBtn')}</p>
        </div>
      )}
    </div>
  );
}
