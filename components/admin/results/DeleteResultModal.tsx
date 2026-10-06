'use client';

import { AlertTriangle, Trash2, X, Loader2 } from 'lucide-react';
import type { AdminResultSummary } from '@/lib/repository';

interface DeleteResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: AdminResultSummary | null;
  isBulk?: boolean;
  bulkCount?: number;
  onConfirm: () => Promise<boolean>;
  loading: boolean;
}

export function DeleteResultModal({
  isOpen,
  onClose,
  result,
  isBulk = false,
  bulkCount = 0,
  onConfirm,
  loading
}: DeleteResultModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-gray-100 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 pb-4 flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-black text-[#1E1B4B]">
              {isBulk ? `Delete ${bulkCount} Results?` : 'Delete Assessment Result?'}
            </h2>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              {isBulk
                ? `You are about to permanently delete ${bulkCount} selected assessment results. This action cannot be undone and will recalculate platform statistics.`
                : 'Are you sure you want to permanently delete this quiz submission record? This will remove all score records and telemetry.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close dialog"
            className="text-gray-400 hover:text-gray-600 p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Target Details Card for Single Delete */}
        {!isBulk && result && (
          <div className="px-6 py-3">
            <div className="p-3.5 bg-rose-50/50 border border-rose-100 rounded-2xl text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-500 font-semibold">Student:</span>
                <span className="font-bold text-gray-900">{result.userName || result.userId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-semibold">Assessment:</span>
                <span className="font-bold text-gray-900">{result.testTitle || result.testId || result.levelId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-semibold">Score:</span>
                <span className="font-bold text-gray-900">
                  {result.totalScore}/{result.maxPossibleScore} ({result.percentage}%)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-semibold">Result ID:</span>
                <span className="font-mono text-[10px] text-gray-500">{result._id}</span>
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="p-6 pt-4 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors shadow-xs disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                Confirm Delete
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
