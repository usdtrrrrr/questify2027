// components/educator/QuestionAnalyticsTable.tsx — Question error rate analytics table for test view
'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, HelpCircle, AlertCircle, BarChart3, CheckCircle2 } from 'lucide-react';

interface QuestionAnalyticsItem {
  questionId: string;
  questionText: string;
  questionType: string;
  category: string;
  totalAttempts: number;
  wrongCount: number;
  errorRate: number;
  isHighErrorRate: boolean;
  topWrongAnswers: Array<{ answer: string; count: number }>;
}

interface QuestionAnalyticsTableProps {
  testId: string;
  role?: 'educator' | 'admin';
}

export function QuestionAnalyticsTable({ testId, role = 'educator' }: QuestionAnalyticsTableProps) {
  const [questions, setQuestions] = useState<QuestionAnalyticsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        setLoading(true);
        const res = await fetch(`/api/${role}/analytics/test/${encodeURIComponent(testId)}/questions`);
        const result = await res.json();
        if (!isMounted) return;

        if (res.ok && result.success) {
          setQuestions(result.questions || []);
        } else {
          setError(result.error || 'Failed to load question error rates');
        }
      } catch (err: any) {
        if (!isMounted) return;
        setError(err.message || 'Error fetching question analytics');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [testId, role]);

  if (loading) {
    return (
      <div className="bg-white rounded-3xl border border-gray-200 p-8 text-center text-xs text-gray-500 font-medium">
        Đang tải phân tích tỷ lệ sai từng câu...
      </div>
    );
  }

  if (error || questions.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-hidden" id="question-error-analytics-card">
      <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-black text-[#1E1B4B] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" /> Phân Tích Tỷ Lệ Sai Theo Từng Câu
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Tổng hợp dữ liệu từ các lượt làm bài hoàn thành chính thức, sắp xếp theo tỷ lệ sai giảm dần.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full text-xs font-bold">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Cảnh báo &gt; 70% sai
          </span>
        </div>
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse" id="question-analytics-table">
          <thead>
            <tr className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-black uppercase tracking-wider text-gray-400">
              <th className="py-3.5 px-6">Câu hỏi</th>
              <th className="py-3.5 px-4 text-center">Dạng câu</th>
              <th className="py-3.5 px-4 text-center">Lượt làm</th>
              <th className="py-3.5 px-4 text-center">Tỷ lệ sai</th>
              <th className="py-3.5 px-6">Đáp án sai phổ biến nhất</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-xs font-semibold">
            {questions.map((q) => {
              const hasAlert = q.errorRate > 70;
              return (
                <tr key={q.questionId} className={`hover:bg-gray-50/80 transition-colors ${hasAlert ? 'bg-rose-50/20' : ''}`}>
                  <td className="py-4 px-6 max-w-sm sm:max-w-md">
                    <div className="flex items-start gap-2.5">
                      {hasAlert && (
                        <span title="Cảnh báo: Tỷ lệ sai vượt quá 70%!" className="shrink-0 mt-0.5 text-rose-600">
                          <AlertTriangle className="w-4 h-4" />
                        </span>
                      )}
                      <div>
                        <p className="font-extrabold text-gray-900 leading-snug line-clamp-2" title={q.questionText}>
                          {q.questionText}
                        </p>
                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-0.5 block">
                          ID: {q.questionId} · {q.category}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="py-4 px-4 text-center whitespace-nowrap">
                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700">
                      {q.questionType.replace('_', ' ')}
                    </span>
                  </td>

                  <td className="py-4 px-4 text-center font-bold text-gray-800">
                    {q.totalAttempts}
                  </td>

                  <td className="py-4 px-4 text-center whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black ${
                      hasAlert
                        ? 'bg-rose-100 text-rose-800 border border-rose-200'
                        : q.errorRate >= 40
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {hasAlert && <AlertCircle className="w-3 h-3 text-rose-600" />}
                      {q.errorRate}%
                    </span>
                  </td>

                  <td className="py-4 px-6 text-gray-600 text-[11px]">
                    {q.topWrongAnswers.length === 0 ? (
                      <span className="text-emerald-600 font-medium">Chưa có lượt trả lời sai</span>
                    ) : (
                      <div className="space-y-1">
                        {q.topWrongAnswers.map((item, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="font-bold text-rose-600 shrink-0">#{idx + 1} ({item.count}x):</span>
                            <span className="truncate max-w-xs text-gray-700" title={item.answer}>
                              {item.answer}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards View (< 768px) */}
      <div className="md:hidden divide-y divide-gray-100" id="question-analytics-mobile-cards">
        {questions.map((q) => {
          const hasAlert = q.errorRate > 70;
          return (
            <div key={q.questionId} className={`p-4 space-y-3 transition-colors ${hasAlert ? 'bg-rose-50/25' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                      ID: {q.questionId}
                    </span>
                    <span className="text-gray-300">·</span>
                    <span className="text-[10px] font-bold text-gray-500 uppercase">
                      {q.category}
                    </span>
                  </div>
                  <p className="font-extrabold text-sm text-gray-900 mt-1 leading-snug">
                    {q.questionText}
                  </p>
                </div>
                <span className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black ${
                  hasAlert
                    ? 'bg-rose-100 text-rose-800 border border-rose-200'
                    : q.errorRate >= 40
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {hasAlert && <AlertCircle className="w-3 h-3 text-rose-600" />}
                  {q.errorRate}% sai
                </span>
              </div>

              <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-100/80">
                <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700">
                  {q.questionType.replace('_', ' ')}
                </span>
                <span className="font-semibold text-gray-600 text-[11px]">
                  {q.totalAttempts} lượt làm ({q.wrongCount} sai)
                </span>
              </div>

              {q.topWrongAnswers.length > 0 && (
                <div className="pt-2 border-t border-gray-100/80 space-y-1.5">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">
                    Đáp án / Mệnh đề sai phổ biến:
                  </p>
                  {q.topWrongAnswers.map((item, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-gray-50/90 border border-gray-100 text-xs flex items-start gap-2">
                      <span className="font-bold text-rose-600 shrink-0 mt-0.5">#{idx + 1} ({item.count}x):</span>
                      <span className="font-medium text-gray-800 leading-snug break-words">
                        {item.answer}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
