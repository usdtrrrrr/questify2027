'use client';

import { X, CheckCircle2, XCircle, Award, Compass, Clock, Calendar, Hash, FileText, Edit2 } from 'lucide-react';
import { UserRoleBadge } from '@/components/UserRoleBadge';

interface ViewResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: any | null;
  loading: boolean;
  onOpenEdit?: (result: any) => void;
}

export function ViewResultModal({
  isOpen,
  onClose,
  result,
  loading,
  onOpenEdit
}: ViewResultModalProps) {
  if (!isOpen) return null;

  const percentage = result?.maxPossibleScore > 0
    ? Math.round((result.totalScore / result.maxPossibleScore) * 100)
    : 0;
  const isPassed = typeof result?.isPassedOverride === 'boolean'
    ? result.isPassedOverride
    : percentage >= (result?.passingThreshold || 70);

  const formattedDate = result?.submittedAt
    ? new Date(result.submittedAt).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : 'Unknown Date';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-100 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-[#1E1B4B]">Assessment Result Details</h2>
              {result?.mode === 'train' ? (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                  Practice Mode
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  Timed Exam
                </span>
              )}
            </div>
            <p className="text-xs text-gray-400 mt-0.5 font-mono">
              ID: {result?._id || 'Loading...'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-3 border-[#4F46E5] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-bold text-gray-500">Retrieving result breakdown...</p>
            </div>
          ) : !result ? (
            <div className="py-12 text-center text-gray-400">
              No result data found or failed to load.
            </div>
          ) : (
            <>
              {/* Score Hero Banner */}
              <div
                className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isPassed
                    ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                    : 'bg-rose-50/60 border-rose-200 text-rose-950'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-2xs ${
                      isPassed ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                    }`}
                  >
                    {isPassed ? (
                      <CheckCircle2 className="w-6 h-6" />
                    ) : (
                      <XCircle className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black tracking-tight">
                        {isPassed ? 'Passed Assessment' : 'Needs Improvement (Failed)'}
                      </span>
                      {typeof result.isPassedOverride === 'boolean' && (
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-white/80 px-2 py-0.5 rounded border">
                          Admin Override
                        </span>
                      )}
                    </div>
                    <p className="text-xs opacity-75 mt-0.5">
                      Passing threshold: ≥{result.passingThreshold || 70}% • Score:{' '}
                      {result.totalScore} of {result.maxPossibleScore} pts
                    </p>
                  </div>
                </div>

                <div className="text-right sm:border-l sm:border-current/15 sm:pl-6">
                  <div className="text-3xl font-black tracking-tight">{percentage}%</div>
                  <div className="text-[11px] font-bold opacity-75">Accuracy</div>
                </div>
              </div>

              {/* Student and Assessment Meta Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Student Info Card */}
                <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-100">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-2">
                    Student Details
                  </span>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#1E1B4B] text-sm">
                        {result.userDisplayName || result.userId}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5 font-mono">
                        {result.userEmail || result.userId}
                      </div>
                    </div>
                    {result.userRole && (
                      <UserRoleBadge role={result.userRole} />
                    )}
                  </div>
                </div>

                {/* Test Info Card */}
                <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-100">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-2">
                    Assessment Info
                  </span>
                  <div className="font-bold text-[#1E1B4B] text-sm">
                    {result.testTitle || result.testId || result.levelId}
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5 font-mono flex items-center gap-1.5">
                    <Hash className="w-3 h-3 text-gray-400" />
                    {result.testId || result.levelId}
                  </div>
                  <div className="text-[11px] text-gray-400 mt-1 flex items-center gap-1" suppressHydrationWarning>
                    <Calendar className="w-3 h-3 text-gray-400" />
                    {formattedDate}
                  </div>
                </div>
              </div>

              {/* Admin Notes if present */}
              {result.notes && (
                <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 mb-1">
                    <FileText className="w-3.5 h-3.5 text-amber-600" />
                    Admin Notes / Remarks
                  </div>
                  <p className="text-xs text-amber-900 font-medium leading-relaxed">
                    {result.notes}
                  </p>
                </div>
              )}

              {/* Category Scores Breakdown */}
              {Array.isArray(result.categoryScores) && result.categoryScores.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                    Category Performance Breakdown
                  </h3>
                  <div className="space-y-2.5">
                    {result.categoryScores.map((cat: any, idx: number) => {
                      const catPct = cat.maxScore > 0
                        ? Math.round((cat.score / cat.maxScore) * 100)
                        : 0;
                      return (
                        <div key={idx} className="p-3 bg-white border border-gray-100 rounded-xl">
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="font-bold text-gray-700 capitalize">
                              {cat.category || `Category ${idx + 1}`}
                            </span>
                            <span className="font-bold text-gray-900">
                              {cat.score} / {cat.maxScore} pts ({catPct}%)
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-[#4F46E5] h-full rounded-full transition-all"
                              style={{ width: `${Math.min(100, Math.max(0, catPct))}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Question Results Breakdown */}
              {Array.isArray(result.questionResults) && result.questionResults.length > 0 ? (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                    Question-by-Question Breakdown ({result.questionResults.length})
                  </h3>
                  <div className="divide-y divide-gray-100 border border-gray-200 rounded-2xl overflow-hidden">
                    {result.questionResults.map((q: any, idx: number) => {
                      const isCorrect = q.isCorrect === true || q.score >= (q.maxScore || 1);
                      return (
                        <div
                          key={idx}
                          className="p-3.5 flex items-start justify-between gap-3 text-xs hover:bg-gray-50/60 transition-colors"
                        >
                          <div className="flex items-start gap-2.5">
                            <div
                              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                                isCorrect
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {idx + 1}
                            </div>
                            <div>
                              <div className="font-bold text-gray-800">
                                {q.questionTitle || q.questionText || `Question ${idx + 1}`}
                              </div>
                              <div className="text-[11px] text-gray-400 font-mono mt-0.5">
                                ID: {q.questionId || `q-${idx + 1}`}
                              </div>
                              {q.feedback && (
                                <p className="text-[11px] text-gray-600 mt-1 italic">
                                  {q.feedback}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span
                              className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded ${
                                isCorrect
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {isCorrect ? 'Correct' : 'Incorrect'} ({q.score ?? 0}/{q.maxScore ?? 0})
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-gray-50 rounded-2xl text-center text-xs text-gray-400">
                  No individual question telemetry saved for this submission.
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 flex items-center justify-between bg-gray-50/50">
          {onOpenEdit && result && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenEdit(result);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-colors shadow-2xs"
            >
              <Edit2 className="w-3.5 h-3.5" />
              Edit This Result
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-100 transition-colors shadow-2xs ml-auto"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
