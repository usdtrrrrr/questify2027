'use client';

import Link from 'next/link';
import { 
  Trophy, 
  CheckCircle2, 
  XCircle, 
  RotateCcw, 
  Compass, 
  Target,
  Clock,
  Flame,
  Award
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface ResultsHeaderProps {
  totalScore: number;
  maxPossibleScore: number;
  testId?: string;
  levelId?: string;
  questionResults?: any[];
  passingThreshold?: number;
}

export function ResultsHeader({ 
  totalScore, 
  maxPossibleScore, 
  testId,
  levelId,
  questionResults = [],
  passingThreshold = 70
}: ResultsHeaderProps) {
  const activeTestId = testId || levelId;
  const { t, locale } = useLanguage();
  const percentage = maxPossibleScore > 0 ? Math.round((totalScore / maxPossibleScore) * 100) : 0;
  const isPassed = percentage >= passingThreshold;

  // Compute question metrics
  const totalQuestions = questionResults.length;
  const correctQuestions = questionResults.filter(q => q.correct).length;
  const incorrectQuestions = totalQuestions - correctQuestions;
  const accuracy = totalQuestions > 0 ? Math.round((correctQuestions / totalQuestions) * 100) : 0;

  // Circular gauge calculations (circumference for radius 44 = 276.46)
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4" id="results-bento-header">
      {/* CARD 1: PRIMARY SCORECARD (7 COLS ON DESKTOP) */}
      <div 
        id="results-primary-scorecard"
        className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs relative overflow-hidden flex flex-col justify-between"
      >
        {/* Subtle decorative background accent */}
        <div 
          className={`absolute top-0 right-0 -mt-10 -mr-10 w-48 h-48 rounded-full blur-2xl pointer-events-none opacity-40 ${
            isPassed ? 'bg-emerald-200' : 'bg-rose-200'
          }`} 
        />

        <div className="relative z-10">
          {/* Status Badge & Quest Level */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <span 
              id="results-status-badge"
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wide uppercase border ${
                isPassed 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {isPassed ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{locale === 'vi' ? 'Đã vượt qua' : 'Passed'}</span>
                </>
              ) : (
                <>
                  <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span>{locale === 'vi' ? 'Cần luyện thêm' : 'Needs Practice'}</span>
                </>
              )}
            </span>

            {activeTestId && (
              <span className="text-xs font-bold text-slate-400 font-mono tracking-wider">
                {activeTestId}
              </span>
            )}
          </div>

          {/* Main Title & Subtitle */}
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight" id="results-hero-title">
            {isPassed 
              ? (locale === 'vi' ? 'Làm bài xuất sắc!' : 'Outstanding Effort!') 
              : (locale === 'vi' ? 'Hoàn thành bài tập!' : 'Quest Completed!')}
          </h1>
          <p className="text-sm font-semibold text-slate-500 mt-1 max-w-md">
            {isPassed
              ? (locale === 'vi' ? 'Bạn đã đạt ngưỡng tiêu chuẩn và hoàn thành bài kiểm tra này.' : 'You met the benchmark requirement and mastered this quest.')
              : (locale === 'vi' ? 'Xem lại các câu trả lời bên dưới để cải thiện điểm số ở lần thử tiếp theo.' : 'Review your answers below to sharpen your skills for the next attempt.')}
          </p>
        </div>

        {/* Score & Gauge Display */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-6 mt-6 border-t border-slate-100 relative z-10">
          <div className="flex items-center gap-5">
            {/* Circular Gauge */}
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                {/* Background Ring */}
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  className="stroke-slate-100"
                  strokeWidth="8"
                  fill="transparent"
                />
                {/* Animated Progress Ring */}
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  className={`transition-all duration-1000 ease-out ${
                    isPassed ? 'stroke-emerald-500' : percentage >= 40 ? 'stroke-amber-500' : 'stroke-rose-500'
                  }`}
                  strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black text-slate-900 leading-none" id="results-percentage-value">
                  {percentage}%
                </span>
                <span className="text-[10px] font-bold text-slate-400 mt-0.5 uppercase tracking-wider">
                  Score
                </span>
              </div>
            </div>

            {/* Score points & benchmark */}
            <div className="flex flex-col">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-black text-slate-900" id="results-total-score-value">
                  {totalScore}
                </span>
                <span className="text-sm font-bold text-slate-400">
                  / {maxPossibleScore} {t('results.pointsLabel')}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mt-1">
                <Target className="w-3.5 h-3.5 text-slate-400" />
                <span>{locale === 'vi' ? `Yêu cầu: ≥ ${passingThreshold}%` : `Benchmark: ≥ ${passingThreshold}%`}</span>
              </div>
            </div>
          </div>

          {/* Retake & Explore Quick Actions */}
          <div className="flex sm:flex-col items-center gap-2">
            {activeTestId && (
              <Link
                href={`/quest/${activeTestId}`}
                id="results-retake-btn"
                className="w-full sm:w-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{locale === 'vi' ? 'Làm lại' : 'Retake'}</span>
              </Link>
            )}
            <Link
              href="/quests"
              id="results-more-quests-btn"
              className="w-full sm:w-auto px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-slate-500" />
              <span>{locale === 'vi' ? 'Khám phá' : 'All Quests'}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* CARD 2: ANALYTICS BENTO TILES (5 COLS ON DESKTOP) */}
      <div className="lg:col-span-5 grid grid-cols-2 gap-4" id="results-bento-metrics">
        {/* Metric 1: Accuracy */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">
              {locale === 'vi' ? 'Độ chính xác' : 'Accuracy'}
            </span>
            <Target className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="my-2">
            <span className="text-3xl font-black text-slate-900">{accuracy}%</span>
          </div>
          <p className="text-[11px] font-semibold text-slate-400 truncate">
            {correctQuestions} / {totalQuestions} {locale === 'vi' ? 'câu đúng' : 'correct'}
          </p>
        </div>

        {/* Metric 2: Mastery Level */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">
              {locale === 'vi' ? 'Xếp loại' : 'Grade Band'}
            </span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div className="my-2">
            <span className={`text-xl sm:text-2xl font-black tracking-tight ${
              percentage >= 85 ? 'text-emerald-600' : percentage >= 70 ? 'text-indigo-600' : percentage >= 40 ? 'text-amber-600' : 'text-rose-600'
            }`}>
              {percentage >= 85 ? 'Master' : percentage >= 70 ? 'Proficient' : percentage >= 40 ? 'Developing' : 'Novice'}
            </span>
          </div>
          <p className="text-[11px] font-semibold text-slate-400">
            {percentage >= 70 ? (locale === 'vi' ? 'Đạt chuẩn' : 'Target met') : (locale === 'vi' ? 'Cần ôn tập' : 'Needs review')}
          </p>
        </div>

        {/* Metric 3: Correct Questions */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">
              {locale === 'vi' ? 'Đúng' : 'Correct'}
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="my-2">
            <span className="text-3xl font-black text-emerald-600">{correctQuestions}</span>
          </div>
          <p className="text-[11px] font-semibold text-slate-400">
            {totalQuestions > 0 ? Math.round((correctQuestions / totalQuestions) * 100) : 0}% {locale === 'vi' ? 'tổng bài' : 'of total'}
          </p>
        </div>

        {/* Metric 4: Incorrect / Needs Review */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">
              {locale === 'vi' ? 'Xem lại' : 'To Review'}
            </span>
            <XCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="my-2">
            <span className="text-3xl font-black text-rose-600">{incorrectQuestions}</span>
          </div>
          <p className="text-[11px] font-semibold text-slate-400">
            {locale === 'vi' ? 'cần chú ý' : 'questions missed'}
          </p>
        </div>
      </div>
    </div>
  );
}
