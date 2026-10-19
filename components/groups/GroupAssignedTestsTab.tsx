'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  Plus,
  Trash2,
  Clock,
  CheckCircle2,
  Award,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { GroupAssignedTestItem } from '@/app/api/groups/[groupId]/details/route';
import { ModalShell } from '@/components/shared/ModalShell';

interface GroupAssignedTestsTabProps {
  groupId: string;
  groupName?: string;
  tests: GroupAssignedTestItem[];
  onOpenAssignModal: () => void;
  onRefresh: () => void;
  isVi?: boolean;
}

export function GroupAssignedTestsTab({
  groupId,
  groupName,
  tests,
  onOpenAssignModal,
  onRefresh,
  isVi = true
}: GroupAssignedTestsTabProps) {
  const [unassigningTest, setUnassigningTest] = useState<GroupAssignedTestItem | null>(null);
  const [isUnassigning, setIsUnassigning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUnassign = async () => {
    if (!unassigningTest) return;
    setIsUnassigning(true);
    setError(null);

    try {
      const res = await fetch(`/api/groups/${groupId}/tests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testId: unassigningTest.testId,
          action: 'unassign'
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to unassign test');
      }

      setUnassigningTest(null);
      onRefresh();
    } catch (err: any) {
      console.error('Error unassigning test:', err);
      setError(err?.message || (isVi ? 'Không thể gỡ bài thi' : 'Failed to unassign test'));
    } finally {
      setIsUnassigning(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-800">
            {isVi ? 'Danh Sách Bài Thi Đã Giao' : 'Assigned Assessments'} ({tests.length})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {isVi
              ? 'Học sinh trong nhóm có quyền truy cập làm các bài thi này'
              : 'Students in this cohort have access to take these assessments'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAssignModal}
          className="px-4 py-2 text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{isVi ? 'Giao thêm bài thi' : 'Assign Assessment'}</span>
        </button>
      </div>

      {/* Tests Grid */}
      {tests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-3">
            <BookOpen className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-slate-800">
            {isVi ? 'Chưa giao bài thi nào cho nhóm' : 'No assessments assigned yet'}
          </h4>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            {isVi
              ? 'Bấm "Giao thêm bài thi" để chọn đề thi từ hệ thống cho học sinh trong nhóm thực hiện.'
              : 'Click "Assign Assessment" to grant this cohort access to an existing test.'}
          </p>
          <button
            type="button"
            onClick={onOpenAssignModal}
            className="mt-4 px-4 py-2 text-xs sm:text-sm font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-2 transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isVi ? 'Giao bài thi ngay' : 'Assign First Test'}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tests.map((test) => {
            return (
              <div
                key={test.testId}
                className="bg-white rounded-2xl border border-slate-200/90 hover:border-indigo-300 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between"
              >
                <div>
                  {/* Category & Badge */}
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/80 uppercase">
                      {test.category}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {test.questionCount} {isVi ? 'câu hỏi' : 'questions'}
                    </span>
                  </div>

                  {/* Title */}
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 line-clamp-2">
                    {test.title}
                  </h4>

                  {/* Completion Rate Progress */}
                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{isVi ? 'Tỉ lệ hoàn thành' : 'Completion Rate'}</span>
                      </span>
                      <span className="font-bold text-slate-900">
                        {test.completedStudentsCount}/{test.totalStudents} ({test.completionRate}%)
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.max(0, test.completionRate))}%` }}
                      />
                    </div>
                  </div>

                  {/* Average Score Badge */}
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-indigo-500" />
                      <span>{isVi ? 'Điểm trung bình:' : 'Cohort Average:'}</span>
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${
                        test.averageScore >= test.passingThreshold
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : test.averageScore > 0
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {test.averageScore > 0 ? `${test.averageScore}%` : (isVi ? 'Chưa có' : 'N/A')}
                    </span>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setUnassigningTest(test)}
                    className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isVi ? 'Gỡ bài thi' : 'Unassign'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Unassign Confirmation Modal */}
      {unassigningTest && (
        <ModalShell
          isOpen={Boolean(unassigningTest)}
          onClose={() => setUnassigningTest(null)}
          title={isVi ? 'Gỡ Bài Thi Khỏi Nhóm?' : 'Unassign Assessment?'}
          icon={<Trash2 className="w-5 h-5 text-rose-600" />}
          maxWidth="sm"
          footer={
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isUnassigning}
                onClick={() => setUnassigningTest(null)}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                {isVi ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isUnassigning}
                onClick={handleUnassign}
                className="px-4 py-2 text-xs sm:text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isUnassigning && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isVi ? 'Xác nhận gỡ bài' : 'Confirm Unassign'}</span>
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {isVi ? (
                <>
                  Bạn có chắc muốn gỡ bài thi <strong className="font-bold text-slate-900">{unassigningTest.title}</strong> khỏi nhóm này không? Các kết quả học sinh đã làm trước đây vẫn được lưu trữ nguyên vẹn.
                </>
              ) : (
                <>
                  Are you sure you want to unassign <strong className="font-bold text-slate-900">{unassigningTest.title}</strong> from this cohort? Existing student attempt history will be preserved.
                </>
              )}
            </p>
          </div>
        </ModalShell>
      )}
    </div>
  );
}
