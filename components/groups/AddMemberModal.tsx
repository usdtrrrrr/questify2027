'use client';

import React, { useState } from 'react';
import { UserPlus, Loader2, AlertCircle, Check } from 'lucide-react';
import { ModalShell } from '@/components/shared/ModalShell';

interface AddMemberModalProps {
  isOpen: boolean;
  groupId: string;
  groupName?: string;
  onClose: () => void;
  onSuccess: (updatedEmails: string[]) => void;
  isVi?: boolean;
}

export function AddMemberModal({
  isOpen,
  groupId,
  groupName,
  onClose,
  onSuccess,
  isVi = true
}: AddMemberModalProps) {
  const [emailsInput, setEmailsInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedEmails = emailsInput
      .split(/[\n,;]+/)
      .map((em) => em.trim().toLowerCase())
      .filter((em) => em.length > 0 && em.includes('@'));

    if (parsedEmails.length === 0) {
      setError(
        isVi
          ? 'Vui lòng nhập ít nhất một địa chỉ email hợp lệ'
          : 'Please enter at least one valid email address'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/groups/${groupId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emails: parsedEmails })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to add students to group');
      }

      const updatedList: string[] = data.group?.studentEmails || [];
      setEmailsInput('');
      onSuccess(updatedList);
      onClose();
    } catch (err: any) {
      console.error('Error adding members:', err);
      setError(err?.message || (isVi ? 'Đã xảy ra lỗi khi thêm học sinh' : 'Error adding students'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={isVi ? 'Thêm Học Sinh Vào Nhóm' : 'Add Students to Cohort'}
      description={
        groupName
          ? `${isVi ? 'Ghi danh học sinh vào lớp' : 'Enroll students in'} ${groupName}`
          : undefined
      }
      icon={<UserPlus className="w-5 h-5 text-indigo-600" />}
      maxWidth="md"
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            {isVi ? 'Hủy' : 'Cancel'}
          </button>
          <button
            type="submit"
            form="form-add-group-members"
            disabled={submitting || !emailsInput.trim()}
            className="px-5 py-2 text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{isVi ? 'Đang thêm...' : 'Adding...'}</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>{isVi ? 'Xác nhận thêm' : 'Confirm Add'}</span>
              </>
            )}
          </button>
        </div>
      }
    >
      <form id="form-add-group-members" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="textarea-member-emails"
            className="block text-xs font-bold text-slate-700 mb-1.5"
          >
            {isVi ? 'Danh sách email học sinh' : 'Student Email Addresses'}
          </label>
          <textarea
            id="textarea-member-emails"
            rows={5}
            value={emailsInput}
            onChange={(e) => setEmailsInput(e.target.value)}
            placeholder={
              isVi
                ? 'hocsinh1@school.edu.vn\nhocsinh2@school.edu.vn\nhocsinh3@school.edu.vn'
                : 'student1@school.edu\nstudent2@school.edu'
            }
            disabled={submitting}
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 placeholder:text-slate-400"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            {isVi
              ? 'Phân tách nhiều email bằng dấu phẩy, chấm phẩy hoặc xuống dòng'
              : 'Separate multiple emails with commas, semicolons, or newlines'}
          </p>
        </div>
      </form>
    </ModalShell>
  );
}
