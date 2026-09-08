'use client';

import { use } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AnswerInput } from '@/components/AnswerInput';
import { useQuizEngine } from '@/hooks/useQuizEngine';
import { QuestModePicker } from '@/components/quest/QuestModePicker';
import { QuestTrainSummary } from '@/components/quest/QuestTrainSummary';
import { QuestSubmitModal } from '@/components/quest/QuestSubmitModal';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useBookmarks } from '@/hooks/useBookmarks';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { 
  BookOpen, 
  Award, 
  Lightbulb, 
  ArrowRight, 
  Check,
  Loader2,
  Lock,
  Volume2,
  VolumeX,
  Bookmark,
  BookmarkCheck
} from 'lucide-react';

export default function QuestLevelPage({ params }: { params: Promise<{ levelId: string }> }) {
  const { levelId } = use(params);
  const searchParams = useSearchParams();
  const queryAttemptId = searchParams.get('attemptId');
  const { t } = useLanguage();
  const { soundEnabled, toggleSound } = useSoundEffects();
  const { isBookmarked, toggleBookmark } = useBookmarks();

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
    evaluations,
    isCheckingSingle,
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
    handleStartGradedTestFromTrain
  } = useQuizEngine(levelId, queryAttemptId);

  if (loading) {
    return (
      <div className="w-full max-w-3xl mx-auto self-center flex items-center justify-center flex-1">
        <div className="text-[#4F46E5] font-black animate-pulse text-xl">{t('questRunner.initializing')}</div>
      </div>
    );
  }

  if (accessError) {
    const isLoginError = accessError.toLowerCase().includes('sign in') || accessError.toLowerCase().includes('log in');

    return (
      <div className="w-full max-w-3xl mx-auto self-center flex flex-col" id="access-restricted-container">
        <div className="p-8 text-center bg-white rounded-[2rem] border-4 border-[#E0E7FF]" id="access-restricted-card">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl font-black">
            <Lock className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-2xl font-black text-[#1E1B4B] mb-2" id="access-restricted-heading">
            {isLoginError ? t('questRunner.authRequired') : t('questRunner.accessRestricted')}
          </h2>
          <p className="text-[#475569] font-medium max-w-md mx-auto mb-6" id="access-restricted-reason">
            {accessError.replace(/^Error:\s*/, '')}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            {isLoginError && (
              <Link
                href={`/signin?callbackUrl=/quest/${encodeURIComponent(levelId)}`}
                id="access-restricted-signin-btn"
                className="px-6 py-3 bg-[#4F46E5] text-white font-bold rounded-xl hover:bg-[#4338CA] transition-colors shadow-md"
              >
                {t('nav.signIn')}
              </Link>
            )}
            <Link
              href="/quests"
              id="access-restricted-back-btn"
              className="px-6 py-3 bg-[#E0E7FF] text-[#4F46E5] font-bold rounded-xl hover:bg-[#C7D2FE] transition-colors"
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
      <div className="w-full max-w-3xl mx-auto self-center flex flex-col">
        <div className="p-8 text-center bg-white rounded-[2rem] border-4 border-[#E0E7FF]">
          <p className="text-[#475569] font-medium">{t('quests.noTestsFound')}</p>
        </div>
        <Link href="/quests" className="mt-8 self-center px-6 py-3 bg-[#E0E7FF] text-[#4F46E5] font-bold rounded-xl hover:bg-[#C7D2FE] transition-colors">
          ← {t('questRunner.backToQuests')}
        </Link>
      </div>
    );
  }

  if (showModePicker && allowedModes.length > 1) {
    return (
      <QuestModePicker
        levelId={levelId}
        testTitle={testTitle}
        allowedModes={allowedModes}
        onSelectMode={handleSelectMode}
      />
    );
  }

  if (activeMode === 'train' && trainFinished) {
    return (
      <QuestTrainSummary
        levelId={levelId}
        testTitle={testTitle}
        questions={questions}
        evaluations={evaluations}
        onRestartPractice={handleRestartPractice}
        onStartGradedTest={handleStartGradedTestFromTrain}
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

  const bookmarkedIndices = questions
    .map((q, idx) => ({ idx, bookmarked: isBookmarked(q.id) }))
    .filter(item => item.bookmarked)
    .map(item => item.idx);

  const currentIsBookmarked = currentQ ? isBookmarked(currentQ.id) : false;

  return (
    <div className="w-full max-w-3xl mx-auto self-center flex flex-col relative" id="quest-runner-container">
      <header className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Link href="/quests" className="text-xs font-bold text-[#6366F1] hover:text-[#4F46E5] transition-colors flex items-center gap-1" id="exit-quest-btn">
              ← {t('questRunner.backToQuests')}
            </Link>

            {/* In-quiz Audio Feedback Toggle */}
            <button
              type="button"
              onClick={toggleSound}
              id="quest-sound-toggle-btn"
              title={soundEnabled ? t('gamification.soundEnabled') : t('gamification.soundMuted')}
              className={`p-1.5 rounded-xl border transition-colors flex items-center gap-1 text-xs font-bold ${
                soundEnabled
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                  : 'bg-slate-100 border-slate-200 text-slate-400 hover:text-slate-600'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline text-[11px]">
                {soundEnabled ? t('gamification.soundShortOn') : t('gamification.soundShortMuted')}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {activeMode === 'train' ? (
              <span className="px-2.5 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1" id="train-mode-pill">
                <BookOpen className="w-3 h-3" /> {t('questRunner.modeTrainBadge')}
              </span>
            ) : (
              <span className="px-2.5 py-0.5 bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1" id="test-mode-pill">
                <Award className="w-3 h-3" /> {t('questRunner.modeTestBadge')}
              </span>
            )}
            <div className="text-xs font-bold text-[#A5B4FC] uppercase tracking-wider">
              LEVEL: {levelId}
            </div>
          </div>
        </div>
        
        <div className="flex items-end justify-between mb-3">
          <h2 className="text-2xl font-black text-[#1E1B4B]">
            {t('questRunner.questionNum').replace('{current}', String(currentIndex + 1)).replace('{total}', String(questions.length))}
          </h2>
          <div className="flex items-center gap-2">
            {/* Bookmark Question Button */}
            <button
              type="button"
              id="bookmark-question-btn"
              onClick={() => toggleBookmark(currentQ, levelId, testTitle)}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                currentIsBookmarked
                  ? 'bg-amber-100/90 text-amber-900 border-amber-300 shadow-xs'
                  : 'bg-white text-slate-500 border-slate-200 hover:border-amber-300 hover:text-amber-700'
              }`}
              title={
                currentIsBookmarked
                  ? t('gamification.unbookmarkTooltip')
                  : t('gamification.bookmarkTooltip')
              }
            >
              {currentIsBookmarked ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5 fill-amber-500 text-amber-700" />
                  <span>{t('gamification.flaggedBadge')}</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{t('gamification.flagForReview')}</span>
                </>
              )}
            </button>

            {currentQ.category && (
              <span className="px-3 py-1 bg-[#E0E7FF] text-[#4F46E5] text-[10px] font-bold rounded-full uppercase tracking-tighter">
                {currentQ.category}
              </span>
            )}
          </div>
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
          
          {currentQ.image_url && 
           !['hotspot', 'svg_coloring', 'coloring', 'target_identification'].includes(currentQ.question_type) && (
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
              evaluation={activeMode === 'train' ? currentEval : null}
              disabled={activeMode === 'train' && Boolean(currentEval)}
            />
          </div>

          {/* Compact Train Mode Explanation Strip */}
          {activeMode === 'train' && currentEval && (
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
                <span className={`px-2.5 py-1 text-[11px] font-black rounded-lg ${
                  currentEval.correct 
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                    : 'bg-slate-200 text-slate-700'
                }`}>
                  {currentEval.correct ? `+${currentQ.points || 10} pts` : '0 pts'}
                </span>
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
            ← {t('questRunner.prevQuestionBtn')}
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
                  id="train-finish-btn"
                  onClick={() => handleNext()}
                  className="px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl transition-colors shadow-lg shadow-emerald-600/30 flex items-center gap-2 cursor-pointer"
                >
                  {t('questRunner.finishPracticeBtn')}
                </button>
              ) : (
                <button
                  type="button"
                  id="train-next-btn"
                  onClick={handleNext}
                  className="px-8 py-4 bg-[#4F46E5] text-white font-black rounded-2xl hover:bg-[#4338CA] transition-colors shadow-lg shadow-[#4F46E5]/30 flex items-center gap-2 cursor-pointer"
                >
                  {t('questRunner.nextQuestionBtn')} <ArrowRight className="w-5 h-5" />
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
                  {submitting ? t('questRunner.submittingBtn') : t('questRunner.submitOfficialBtn')} <span className="text-xl">⚡</span>
                </button>
              </div>
            ) : (
              <button
                onClick={handleNext}
                id="test-next-btn"
                className="px-8 py-4 bg-[#4F46E5] text-white font-black rounded-2xl hover:bg-[#4338CA] transition-colors shadow-lg shadow-[#4F46E5]/30 flex items-center gap-2 cursor-pointer"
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
        bookmarkedIndices={bookmarkedIndices}
        onSelectQuestion={(idx) => setCurrentIndex(idx)}
      />
    </div>
  );
}
