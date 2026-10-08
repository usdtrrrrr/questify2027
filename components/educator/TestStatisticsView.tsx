'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Users,
  Award,
  TrendingUp,
  BarChart3,
  CheckCircle2,
  XCircle,
  Clock,
  Layers,
  Sparkles,
  Share2,
  ExternalLink,
  Copy,
  Check,
  Activity,
  Percent,
  FileQuestion,
  Search,
  Filter,
  Info,
  ChevronDown
} from 'lucide-react';
import type { TestDetailedStats, TestSubmissionSummary } from '@/lib/repository';
import { QuestionAnalyticsTable } from './QuestionAnalyticsTable';

interface TestStatisticsViewProps {
  test: {
    id: string;
    _id?: string;
    title: string;
    category?: string;
    difficulty?: string;
    duration?: string;
    passing_threshold?: number;
    is_published?: boolean;
    allowedModes?: string[];
  };
  questions: any[];
  stats: TestDetailedStats | null;
}

export function TestStatisticsView({ test, questions, stats }: TestStatisticsViewProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | 'test' | 'train'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'passed' | 'failed'>('all');

  const passingThreshold = test.passing_threshold ?? 75;

  const handleCopyLink = () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}/quest/${test.id}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  // Question Analytics
  const questionAnalytics = useMemo(() => {
    const totalPoints = questions.reduce((sum, q) => sum + (Number(q.points) || 1), 0);
    const byType: Record<string, number> = {};
    const byCategory: Record<string, number> = {};

    questions.forEach((q) => {
      const type = q.question_type || q.type || 'single_choice';
      byType[type] = (byType[type] || 0) + 1;

      const cat = q.category || test.category || 'General';
      byCategory[cat] = (byCategory[cat] || 0) + 1;
    });

    return {
      totalQuestions: questions.length,
      totalPoints,
      byType,
      byCategory
    };
  }, [questions, test.category]);

  // Filtered Submissions
  const filteredSubmissions = useMemo(() => {
    if (!stats?.recentSubmissions) return [];
    return stats.recentSubmissions.filter((sub) => {
      // Mode filter
      if (modeFilter !== 'all' && sub.mode !== modeFilter) return false;

      // Status filter
      if (statusFilter === 'passed' && !sub.isPassed) return false;
      if (statusFilter === 'failed' && sub.isPassed) return false;

      // Search filter
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const student = (sub.userName || sub.userUsername || sub.userEmail || sub.userId || '').toLowerCase();
        return student.includes(q);
      }
      return true;
    });
  }, [stats, modeFilter, statusFilter, searchTerm]);

  const hasSubmissions = stats && stats.totalAttempts > 0;

  const formatSubmissionDate = (dateVal: string | Date | undefined) => {
    if (!dateVal) return 'Recently';
    try {
      const d = new Date(dateVal);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return String(dateVal);
    }
  };

  return (
    <div className="space-y-8" id="test-statistics-section">
      {/* Top Quick Action Bar */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-indigo-950 p-6 rounded-3xl text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 text-xs font-bold uppercase tracking-wider border border-indigo-400/20">
              Live Assessment Intelligence
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
              test.is_published ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
            }`}>
              {test.is_published ? 'Published & Active' : 'Draft Assessment'}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            Performance Statistics for &ldquo;{test.title}&rdquo;
          </h2>
          <p className="text-indigo-200/90 text-sm mt-1 max-w-2xl font-normal">
            Real-time telemetry on student completion, pass rates, score distribution, and question bank metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 relative z-10 shrink-0">
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 active:scale-95 text-white font-bold rounded-xl text-xs backdrop-blur-sm border border-white/20 transition-all shadow-xs"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>Link Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-indigo-200" />
                <span>Copy Student Link</span>
              </>
            )}
          </button>

          <Link
            href={`/quest/${test.id}`}
            target="_blank"
            className="flex items-center gap-2 px-4 py-2.5 bg-white text-indigo-900 hover:bg-indigo-50 active:scale-95 font-bold rounded-xl text-xs transition-all shadow-md"
          >
            <span>Preview Assessment</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Decorative background glow */}
        <div className="absolute right-0 top-0 -mt-8 -mr-8 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* KPI Cards Grid or Empty State Banner */}
      {!hasSubmissions ? (
        <div className="flex items-center gap-3 px-5 py-4 bg-white border border-gray-200 rounded-2xl text-slate-700 text-sm font-medium shadow-xs">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Info className="w-4 h-4" />
          </div>
          <span>Chưa có học sinh làm bài — chia sẻ link để bắt đầu nhận dữ liệu</span>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Total Submissions */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs hover:border-indigo-200 transition-colors">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Total Attempts</span>
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[#1E1B4B]">
              {stats?.totalAttempts || 0}
            </div>
            <div className="text-xs font-semibold text-gray-500 mt-2 flex items-center gap-1.5">
              <span className="text-indigo-600 font-bold">{stats?.modes.test || 0}</span> test mode
              <span>•</span>
              <span className="text-violet-600 font-bold">{stats?.modes.train || 0}</span> practice
            </div>
          </div>

          {/* Distinct Students */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs hover:border-indigo-200 transition-colors">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Unique Students</span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[#1E1B4B]">
              {stats?.distinctStudents || 0}
            </div>
            <div className="text-xs font-semibold text-gray-500 mt-2">
              Learners engaged
            </div>
          </div>

          {/* Pass Rate */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs hover:border-indigo-200 transition-colors">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Pass Rate</span>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                (stats?.passRate ?? 0) >= passingThreshold ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
              }`}>
                <Percent className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <div className={`text-2xl sm:text-3xl font-black ${
                hasSubmissions
                  ? (stats?.passRate ?? 0) >= passingThreshold ? 'text-emerald-600' : 'text-amber-600'
                  : 'text-gray-400'
              }`}>
                {hasSubmissions ? `${stats?.passRate}%` : '—'}
              </div>
            </div>
            <div className="text-xs font-semibold text-gray-500 mt-2">
              Target: <span className="font-bold text-gray-700">{passingThreshold}% passing</span>
            </div>
          </div>

          {/* Average Score */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs hover:border-indigo-200 transition-colors">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Average Score</span>
              <div className="w-8 h-8 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[#1E1B4B]">
              {hasSubmissions ? `${stats?.averageScore}%` : '—'}
            </div>
            <div className="text-xs font-semibold text-gray-500 mt-2">
              Cohort mean percentage
            </div>
          </div>

          {/* Score Range: High / Median / Low */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs hover:border-indigo-200 transition-colors col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Score Range</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-gray-400 font-semibold">High:</span>
                <span className="text-emerald-600 font-black">{hasSubmissions ? `${stats?.highestScore}%` : '—'}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-gray-400 font-semibold">Median:</span>
                <span className="text-indigo-600 font-black">{hasSubmissions ? `${stats?.medianScore}%` : '—'}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-gray-400 font-semibold">Low:</span>
                <span className="text-rose-600 font-black">{hasSubmissions ? `${stats?.lowestScore}%` : '—'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cohort Score Distribution & Question Bank Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Cols: Score Distribution */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-black text-[#1E1B4B]">Score Distribution</h3>
              <p className="text-xs text-gray-500 mt-0.5">Performance bracket segmentation across all student submissions</p>
            </div>
            <span className="text-xs font-bold px-3 py-1 bg-gray-100 text-gray-700 rounded-lg">
              {stats?.totalAttempts || 0} Total Evaluated
            </span>
          </div>

          {!hasSubmissions ? (
            <div className="p-8 rounded-2xl bg-gray-50/70 border border-dashed border-gray-200 text-center space-y-2">
              <BarChart3 className="w-8 h-8 text-gray-300 mx-auto" />
              <p className="text-sm font-bold text-gray-700">No submission data yet</p>
              <p className="text-xs text-gray-400 max-w-xs mx-auto">
                Once students complete this assessment, their scores will automatically populate this performance distribution chart.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Stacked Percentage Bar */}
              <div className="h-4 w-full rounded-full bg-gray-100 overflow-hidden flex">
                {stats?.scoreDistribution.map((item, idx) => {
                  if (item.count === 0) return null;
                  return (
                    <div
                      key={idx}
                      className={`${item.color} h-full transition-all duration-500`}
                      style={{ width: `${Math.max(item.percentage, 3)}%` }}
                      title={`${item.label} (${item.range}): ${item.count} submissions (${item.percentage}%)`}
                    />
                  );
                })}
              </div>

              {/* Distribution Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {stats?.scoreDistribution.map((bracket, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-gray-50/70 border border-gray-100 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-gray-800">{bracket.label}</span>
                      <span className="text-[11px] font-semibold text-gray-400">{bracket.range}</span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-xl font-black text-[#1E1B4B]">{bracket.count}</span>
                      <span className="text-xs font-bold text-gray-500">{bracket.percentage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`${bracket.color} h-full rounded-full`}
                        style={{ width: `${bracket.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mode Participation Ratio */}
          <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <span className="font-bold text-gray-600">Assessment Delivery Format:</span>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
                <span className="font-semibold text-gray-700">
                  Test Mode: <strong className="text-gray-900">{stats?.modes.test || 0}</strong> ({stats?.totalAttempts ? Math.round(((stats.modes.test || 0) / stats.totalAttempts) * 100) : 0}%)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-violet-500"></span>
                <span className="font-semibold text-gray-700">
                  Train Mode: <strong className="text-gray-900">{stats?.modes.train || 0}</strong> ({stats?.totalAttempts ? Math.round(((stats.modes.train || 0) / stats.totalAttempts) * 100) : 0}%)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Test Question Bank Specs */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-5">
          <div>
            <h3 className="text-base font-black text-[#1E1B4B]">Assessment Blueprint</h3>
            <p className="text-xs text-gray-500 mt-0.5">Curriculum composition and question structures</p>
          </div>

          <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Total Test Points</span>
              <p className="text-2xl font-black text-[#1E1B4B]">{questionAnalytics.totalPoints} pts</p>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Total Questions</span>
              <p className="text-2xl font-black text-[#1E1B4B]">{questionAnalytics.totalQuestions}</p>
            </div>
          </div>

          {/* Question Type Breakdown */}
          <div className="space-y-2.5">
            <span className="text-xs font-black uppercase tracking-wider text-gray-400">Question Types</span>
            <div className="space-y-1.5">
              {Object.entries(questionAnalytics.byType).length === 0 ? (
                <p className="text-xs text-gray-400 italic">No questions added yet.</p>
              ) : (
                Object.entries(questionAnalytics.byType).map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between p-2 rounded-xl bg-gray-50/80 text-xs">
                    <span className="font-semibold text-gray-700 capitalize">
                      {type.replace(/_/g, ' ')}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-white border border-gray-200 font-bold text-gray-900">
                      {count}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Assessment Rules Summary */}
          <div className="pt-3 border-t border-gray-100 space-y-2">
            <span className="text-xs font-black uppercase tracking-wider text-gray-400">Rules & Configuration</span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded-xl bg-gray-50 text-gray-600">
                <span className="text-gray-400 block text-[10px] font-bold">Passing Mark</span>
                <strong className="text-gray-900 font-bold">{passingThreshold}%</strong>
              </div>
              <div className="p-2 rounded-xl bg-gray-50 text-gray-600">
                <span className="text-gray-400 block text-[10px] font-bold">Duration</span>
                <strong className="text-gray-900 font-bold">{test.duration || '40m'}</strong>
              </div>
              <div className="p-2 rounded-xl bg-gray-50 text-gray-600">
                <span className="text-gray-400 block text-[10px] font-bold">Difficulty</span>
                <strong className="text-gray-900 font-bold">{test.difficulty || 'Medium'}</strong>
              </div>
              <div className="p-2 rounded-xl bg-gray-50 text-gray-600">
                <span className="text-gray-400 block text-[10px] font-bold">Mode Access</span>
                <strong className="text-gray-900 font-bold">{(test.allowedModes || ['test']).join(', ')}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Question Error Analytics Table */}
      <QuestionAnalyticsTable testId={test.id || (test as any)._id} />

      {/* Recent Submissions Log Table */}
      <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-hidden">
        {/* Table Header with Filters */}
        <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-black text-[#1E1B4B]">Student Submissions Log</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Chronological log of student attempts, individual scores, and pass/fail statuses.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full md:w-auto">
            {/* Search filter */}
            <div className="relative w-full sm:w-48">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Filter by student..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-2 sm:py-1.5 text-xs font-semibold rounded-xl bg-gray-50 border border-gray-200 focus:bg-white focus:border-indigo-500 outline-none transition-all w-full"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* Mode filter */}
              <div className="relative flex-1 sm:flex-initial">
                <select
                  value={modeFilter}
                  onChange={(e: any) => setModeFilter(e.target.value)}
                  className="appearance-none pl-2.5 pr-7 py-2 sm:py-1.5 text-xs font-bold rounded-xl bg-gray-50 border border-gray-200 text-gray-700 outline-none cursor-pointer w-full"
                >
                  <option value="all">All Modes</option>
                  <option value="test">Test Mode</option>
                  <option value="train">Train Mode</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
              </div>

              {/* Status filter */}
              <div className="relative flex-1 sm:flex-initial">
                <select
                  value={statusFilter}
                  onChange={(e: any) => setStatusFilter(e.target.value)}
                  className="appearance-none pl-2.5 pr-7 py-2 sm:py-1.5 text-xs font-bold rounded-xl bg-gray-50 border border-gray-200 text-gray-700 outline-none cursor-pointer w-full"
                >
                  <option value="all">All Results</option>
                  <option value="passed">Passed Only</option>
                  <option value="failed">Needs Review</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          </div>
        </div>

        {/* Table Content or Zero State */}
        {!hasSubmissions ? (
          <div className="p-12 text-center max-w-md mx-auto space-y-3">
            <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto mb-2">
              <Activity className="w-6 h-6" />
            </div>
            <h4 className="text-base font-black text-[#1E1B4B]">No Student Submissions Yet</h4>
            <p className="text-xs text-gray-500 leading-relaxed font-medium">
              Share the assessment link with your students. As soon as they complete the quiz, their scores and results will be listed here.
            </p>
            <div className="pt-2 flex justify-center">
              <button
                onClick={handleCopyLink}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white font-bold rounded-xl text-xs hover:bg-indigo-700 active:scale-95 transition-all shadow-xs"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Copy Student Link</span>
              </button>
            </div>
          </div>
        ) : filteredSubmissions.length === 0 ? (
          <div className="p-10 text-center text-xs text-gray-500 font-medium">
            No submissions matched your search or filters.
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-black uppercase tracking-wider text-gray-400">
                    <th className="py-3 px-6">Student</th>
                    <th className="py-3 px-6">Mode</th>
                    <th className="py-3 px-6">Score</th>
                    <th className="py-3 px-6">Outcome</th>
                    <th className="py-3 px-6 text-right">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs font-semibold">
                  {filteredSubmissions.map((sub) => {
                    const studentName = sub.userName || sub.userUsername || (sub.userEmail ? sub.userEmail.split('@')[0] : 'Student');
                    const studentDetail = sub.userEmail || (sub.userUsername ? `@${sub.userUsername}` : sub.userId);

                    return (
                      <tr key={sub.id} className="hover:bg-gray-50/80 transition-colors">
                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center shrink-0">
                              {studentName.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-extrabold text-gray-900 truncate">{studentName}</p>
                              <p className="text-[11px] text-gray-400 truncate">{studentDetail}</p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-6">
                          <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider ${
                            sub.mode === 'train'
                              ? 'bg-violet-50 text-violet-700 border border-violet-200'
                              : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          }`}>
                            {sub.mode === 'train' ? 'Train' : 'Test'}
                          </span>
                        </td>

                        <td className="py-3.5 px-6">
                          <div className="flex items-baseline gap-1.5">
                            <span className={`font-black text-sm ${
                              sub.isPassed ? 'text-emerald-700' : 'text-rose-700'
                            }`}>
                              {sub.percentage}%
                            </span>
                            <span className="text-[11px] text-gray-400 font-semibold">
                              ({sub.score}/{sub.maxScore} pts)
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-6">
                          {sub.isPassed ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Passed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              Needs Review
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-6 text-right text-gray-500 text-[11px] font-medium" suppressHydrationWarning>
                          {formatSubmissionDate(sub.submittedAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View (< 768px) */}
            <div className="md:hidden divide-y divide-gray-100" id="submissions-mobile-cards">
              {filteredSubmissions.map((sub) => {
                const studentName = sub.userName || sub.userUsername || (sub.userEmail ? sub.userEmail.split('@')[0] : 'Student');
                const studentDetail = sub.userEmail || (sub.userUsername ? `@${sub.userUsername}` : sub.userId);

                return (
                  <div key={sub.id} className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center shrink-0">
                          {studentName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-extrabold text-sm text-gray-900 truncate">{studentName}</p>
                          <p className="text-[11px] text-gray-400 truncate">{studentDetail}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`text-base font-black ${
                          sub.isPassed ? 'text-emerald-700' : 'text-rose-700'
                        }`}>
                          {sub.percentage}%
                        </span>
                        <p className="text-[10px] text-gray-400 font-semibold">
                          {sub.score}/{sub.maxScore} pts
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-50">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                          sub.mode === 'train'
                            ? 'bg-violet-50 text-violet-700 border border-violet-200'
                            : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        }`}>
                          {sub.mode === 'train' ? 'Train' : 'Test'}
                        </span>
                        {sub.isPassed ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Passed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3 h-3 text-rose-600" />
                            Needs Review
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-gray-400 font-medium" suppressHydrationWarning>
                        {formatSubmissionDate(sub.submittedAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
