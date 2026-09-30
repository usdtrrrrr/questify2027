// app/educator/students/[userId]/analytics/page.tsx — Student Analytics detail page for educators
'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  User, 
  AlertTriangle, 
  TrendingUp, 
  Award, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ShieldAlert, 
  BookOpen, 
  HelpCircle 
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { formatVietnamDateTime } from '@/lib/utils/date';

interface StudentAnalyticsData {
  success: boolean;
  student: {
    id: string;
    name: string;
    email: string;
    username?: string;
  };
  weakestCategory: {
    name: string;
    errorRate: number;
    totalQuestions: number;
  };
  recentWrongQuestions: Array<{
    questionId: string;
    questionText: string;
    category: string;
    userSelectedAnswer: any;
    correctAnswer: any;
    testId: string;
    submittedAt: string;
  }>;
  scoreTrend: Array<{
    resultId: string;
    testId: string;
    testTitle: string;
    score: number;
    maxScore: number;
    percentage: number;
    date: string;
  }>;
  totalCompletedAttempts: number;
  totalResultsCount: number;
  error?: string;
}

export default function StudentAnalyticsPage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = use(params);
  const { t } = useLanguage();

  const [data, setData] = useState<StudentAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchAnalytics() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`/api/educator/analytics/student/${encodeURIComponent(userId)}`);
        const result = await res.json();
        if (!isMounted) return;

        if (!res.ok || !result.success) {
          setError(result.error || `HTTP ${res.status}: Access Denied or Student Not Found`);
          return;
        }

        setData(result);
      } catch (err: any) {
        if (!isMounted) return;
        setError(err.message || 'Failed to fetch student analytics');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchAnalytics();
    return () => {
      isMounted = false;
    };
  }, [userId]);

  if (loading) {
    return (
      <div className="w-full max-w-5xl mx-auto py-12 px-4 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500 font-bold">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span>Đang tổng hợp dữ liệu học sinh...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="w-full max-w-4xl mx-auto py-12 px-4" id="student-analytics-error">
        <div className="p-8 rounded-3xl bg-red-50 border border-red-200 text-center text-red-900 shadow-sm">
          <div className="w-14 h-14 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black mb-2">Không có quyền truy cập</h2>
          <p className="text-sm text-red-700 max-w-md mx-auto mb-6">
            {error || 'Học sinh này không thuộc bất kỳ nhóm lớp nào do bạn quản lý.'}
          </p>
          <Link
            href="/educator/groups"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-red-600 text-white font-bold rounded-xl text-xs hover:bg-red-700 transition-colors shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại Quản lý Nhóm
          </Link>
        </div>
      </div>
    );
  }

  const { student, weakestCategory, recentWrongQuestions, scoreTrend } = data;

  return (
    <div className="w-full max-w-5xl mx-auto py-8 px-4 sm:px-6 flex flex-col gap-8" id="student-analytics-page">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/educator/groups"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Quay lại Nhóm Lớp
        </Link>
        <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-bold rounded-full uppercase tracking-wider">
          Student Performance Analytics
        </span>
      </div>

      {/* Student Profile Header */}
      <div className="bg-gradient-to-r from-ink to-primary/80 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-xl border border-primary/40">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 text-accent font-black text-2xl flex items-center justify-center border border-white/20 shadow-inner">
              {student.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{student.name}</h1>
              <p className="text-slate-300 text-xs sm:text-sm font-medium mt-0.5">
                {student.email} {student.username ? `· @${student.username}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/10 text-center">
              <span className="text-[10px] uppercase font-bold text-white/70 block">Bài Test Hoàn Thành</span>
              <strong className="text-lg font-black text-white">{data.totalCompletedAttempts}</strong>
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/10 text-center">
              <span className="text-[10px] uppercase font-bold text-white/70 block">Tổng Lượt Nộp</span>
              <strong className="text-lg font-black text-accent">{data.totalResultsCount}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Weakest Category Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-3xl bg-amber-50 border border-amber-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-black uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" /> Danh Mục Yếu Nhất
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-200 text-amber-900">
                {weakestCategory.errorRate}% sai
              </span>
            </div>
            <h3 className="text-xl font-black text-slate-900 mb-1">{weakestCategory.name}</h3>
            <p className="text-xs text-amber-800/80">
              Tổng số câu đã làm trong danh mục: <strong>{weakestCategory.totalQuestions}</strong> câu
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-amber-200/60 text-[11px] text-amber-700 font-medium">
            💡 Gợi ý: Giao thêm bài luyện tập thuộc danh mục này để học sinh củng cố kiến thức.
          </div>
        </div>

        {/* Score Trend Overview */}
        <div className="md:col-span-2 p-6 rounded-3xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" /> Xu Hướng Điểm Qua Các Lần Test
            </h3>
            <span className="text-xs text-slate-400 font-semibold">{scoreTrend.length} lượt thi chính thức</span>
          </div>

          {scoreTrend.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 font-medium">
              Chưa có dữ liệu bài test chính thức nào.
            </div>
          ) : (
            <div className="space-y-2">
              {scoreTrend.map((item, idx) => (
                <div key={item.resultId || idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/80 transition-colors">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-800 truncate">{item.testTitle}</p>
                    <span className="text-[10px] text-slate-400">{formatVietnamDateTime(item.date)}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-black px-2.5 py-1 rounded-lg ${
                      item.percentage >= 75 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {item.percentage}% ({item.score}/{item.maxScore}đ)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Incorrect Questions */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <XCircle className="w-5 h-5 text-rose-600" /> Các Câu Sai Gần Đây Của Học Sinh
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chi tiết câu trả lời học sinh đã chọn so với đáp án chính xác để giáo viên hướng dẫn khắc phục.
            </p>
          </div>
          <span className="text-xs font-bold text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
            {recentWrongQuestions.length} câu
          </span>
        </div>

        {recentWrongQuestions.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs font-medium">
            🎉 Học sinh chưa có câu trả lời sai nào gần đây hoặc chưa có lượt nộp bài.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentWrongQuestions.map((q, idx) => (
              <div key={idx} className="p-6 hover:bg-slate-50/60 transition-colors">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider mb-1.5 inline-block">
                      {q.category}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 leading-snug">
                      {q.questionText}
                    </h4>
                  </div>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                    {formatVietnamDateTime(q.submittedAt)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-xs">
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900">
                    <span className="text-[10px] uppercase font-black text-rose-700 block mb-0.5">
                      Đáp án học sinh đã chọn:
                    </span>
                    <strong className="block break-words">
                      {typeof q.userSelectedAnswer === 'object'
                        ? JSON.stringify(q.userSelectedAnswer)
                        : String(q.userSelectedAnswer || '(Để trống)')}
                    </strong>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                    <span className="text-[10px] uppercase font-black text-emerald-700 block mb-0.5">
                      Đáp án chính xác:
                    </span>
                    <strong className="block break-words">
                      {typeof q.correctAnswer === 'object'
                        ? JSON.stringify(q.correctAnswer)
                        : String(q.correctAnswer || '—')}
                    </strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
