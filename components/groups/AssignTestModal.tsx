'use client';

import React, { useState } from 'react';
import { BookOpen, Search, Plus, Check, Loader2, AlertCircle } from 'lucide-react';
import { ModalShell } from '@/components/shared/ModalShell';

interface AssignTestModalProps {
  isOpen: boolean;
  groupId: string;
  groupName?: string;
  availableTests: Array<{
    testId: string;
    title: string;
    category: string;
    questionCount: number;
    isPublished: boolean;
    isAssigned: boolean;
  }>;
  onClose: () => void;
  onSuccess: () => void;
  isVi?: boolean;
}

export function AssignTestModal({
  isOpen,
  groupId,
  groupName,
  availableTests,
  onClose,
  onSuccess,
  isVi = true
}: AssignTestModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filteredTests = availableTests.filter((t) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      t.testId.toLowerCase().includes(q)
    );
  });

  const handleAssign = async (testId: string) => {
    setError(null);
    setAssigningId(testId);
    try {
      const res = await fetch(`/api/groups/${groupId}/tests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testId, action: 'assign' })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to assign test');
      }

      onSuccess();
    } catch (err: any) {
      console.error('Error assigning test:', err);
      setError(err?.message || (isVi ? 'Không thể giao bài thi' : 'Failed to assign test'));
    } finally {
      setAssigningId(null);
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={isVi ? 'Giao Thêm Bài Thi Cho Nhóm' : 'Assign Assessment to Cohort'}
      description={
        groupName
          ? `${isVi ? 'Chọn bài thi cần giao cho lớp' : 'Select an assessment to assign to'} ${groupName}`
          : undefined
      }
      icon={<BookOpen className="w-5 h-5 text-indigo-600" />}
      maxWidth="xl"
      footer={
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            {isVi ? 'Đóng' : 'Close'}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isVi ? 'Tìm kiếm bài thi theo tiêu đề, chuyên mục...' : 'Search assessments by title or category...'}
            className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 placeholder:text-slate-400"
          />
        </div>

        {/* List of tests */}
        <div className="border border-slate-200 rounded-2xl divide-y divide-slate-100 max-h-80 overflow-y-auto">
          {filteredTests.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {isVi ? 'Không tìm thấy bài thi phù hợp' : 'No matching assessments found'}
            </div>
          ) : (
            filteredTests.map((test) => {
              const isBusy = assigningId === test.testId;

              return (
                <div
                  key={test.testId}
                  className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {test.title}
                      </h4>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600">
                        {test.category}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {test.questionCount} {isVi ? 'câu hỏi' : 'questions'}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {test.isAssigned ? (
                      <span className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{isVi ? 'Đã giao' : 'Assigned'}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAssign(test.testId)}
                        className="px-3.5 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {isBusy ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>{isVi ? 'Đang giao...' : 'Assigning...'}</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>{isVi ? 'Giao bài' : 'Assign'}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </ModalShell>
  );
}
