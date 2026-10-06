'use client';

import { useState, useEffect } from 'react';
import { X, CheckCircle2, XCircle, Loader2, Save, ChevronDown } from 'lucide-react';
import type { AdminResultSummary } from '@/lib/repository';

interface EditResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: AdminResultSummary | null;
  onSave: (id: string, updatedData: any) => Promise<boolean>;
  loading: boolean;
}

export function EditResultModal({
  isOpen,
  onClose,
  result,
  onSave,
  loading
}: EditResultModalProps) {
  const [totalScore, setTotalScore] = useState<number>(() => result?.totalScore ?? 0);
  const [maxPossibleScore, setMaxPossibleScore] = useState<number>(() => result?.maxPossibleScore || 100);
  const [mode, setMode] = useState<string>(() => result?.mode || 'test');
  const [passOverride, setPassOverride] = useState<'auto' | 'pass' | 'fail'>(() => {
    if (typeof result?.isPassedOverride === 'boolean') {
      return result.isPassedOverride ? 'pass' : 'fail';
    }
    return 'auto';
  });
  const [notes, setNotes] = useState<string>(() => result?.notes || '');
  const [userId, setUserId] = useState<string>(() => result?.userId || '');
  const [levelId, setLevelId] = useState<string>(() => result?.levelId || '');

  if (!isOpen || !result) return null;

  const calculatedPercentage = maxPossibleScore > 0
    ? Math.round((totalScore / maxPossibleScore) * 100)
    : 0;

  const threshold = result.passingThreshold || 70;
  const isAutoPassed = calculatedPercentage >= threshold;
  const finalPassed = passOverride === 'auto'
    ? isAutoPassed
    : passOverride === 'pass';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload: any = {
      totalScore: Number(totalScore),
      maxPossibleScore: Number(maxPossibleScore),
      mode,
      notes: notes.trim(),
      userId: userId.trim(),
      levelId: levelId.trim(),
      isPassedOverride:
        passOverride === 'auto'
          ? null
          : passOverride === 'pass'
    };

    await onSave(result._id, payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-gray-100 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div>
            <h2 className="text-xl font-black text-[#1E1B4B]">Edit Assessment Result</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Update scores, override pass/fail status, or modify metadata.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close dialog"
            className="p-2 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto max-h-[75vh]">
          {/* Target User & Test Summary */}
          <div className="p-3.5 bg-gray-50 rounded-2xl border border-gray-200/60 space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-400 font-semibold">Student:</span>
              <span className="font-bold text-gray-800">{result.userName || result.userId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400 font-semibold">Assessment:</span>
              <span className="font-bold text-gray-800">{result.testTitle || result.levelId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400 font-semibold">Pass Threshold:</span>
              <span className="font-bold text-gray-800">≥{threshold}%</span>
            </div>
          </div>

          {/* Scores Row */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Score Earned
              </label>
              <input
                type="number"
                min={0}
                max={maxPossibleScore * 2}
                value={totalScore}
                onChange={(e) => setTotalScore(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none font-bold text-[#1E1B4B]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Max Possible Score
              </label>
              <input
                type="number"
                min={1}
                value={maxPossibleScore}
                onChange={(e) => setMaxPossibleScore(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none font-bold text-[#1E1B4B]"
                required
              />
            </div>
          </div>

          {/* Live Accuracy & Pass Status Preview */}
          <div
            className={`p-3.5 rounded-xl border flex items-center justify-between transition-colors ${
              finalPassed
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-rose-50/70 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold">
              {finalPassed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>Status: {finalPassed ? 'Passed' : 'Failed'}</span>
            </div>
            <span className="text-sm font-black tracking-tight">
              {calculatedPercentage}%
            </span>
          </div>

          {/* Status Override Selector */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Pass / Fail Status Override
            </label>
            <div className="relative">
              <select
                value={passOverride}
                onChange={(e) => setPassOverride(e.target.value as any)}
                className="w-full appearance-none pl-3 pr-8 py-2 text-xs font-semibold bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none cursor-pointer"
              >
                <option value="auto">Automatic (Based on score ≥{threshold}%)</option>
                <option value="pass">Force Pass (Override)</option>
                <option value="fail">Force Fail (Override)</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">
              Override allows you to mark students as passed/failed regardless of numeric score.
            </p>
          </div>

          {/* Mode Selector */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Submission Mode
            </label>
            <div className="relative">
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="w-full appearance-none pl-3 pr-8 py-2 text-xs font-semibold bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none cursor-pointer"
              >
                <option value="test">Timed Assessment Exam</option>
                <option value="train">Practice / Training Mode</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
                <ChevronDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Admin Notes */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Admin Notes / Feedback Remarks
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add review feedback, adjustment explanation, or special accommodation notes..."
              className="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-xl focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/20 outline-none resize-none font-medium placeholder:text-gray-400"
            />
          </div>

          {/* Advanced Meta (User & Level ID) */}
          <div className="pt-2 border-t border-gray-100">
            <details className="text-xs text-gray-500 cursor-pointer">
              <summary className="font-bold text-gray-600 hover:text-gray-900 select-none">
                Advanced Target Identifiers
              </summary>
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 mb-1">
                    User Identifier
                  </label>
                  <input
                    type="text"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 mb-1">
                    Level / Test ID
                  </label>
                  <input
                    type="text"
                    value={levelId}
                    onChange={(e) => setLevelId(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg font-mono"
                  />
                </div>
              </div>
            </details>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-xl transition-colors shadow-xs disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
