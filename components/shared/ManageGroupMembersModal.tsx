'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Users,
  UserPlus,
  UserMinus,
  Search,
  Copy,
  Check,
  AlertCircle,
  Loader2,
  Mail,
  RefreshCw
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface ManageGroupMembersModalProps {
  groupId: string;
  groupName?: string;
  isOpen: boolean;
  onClose: () => void;
  onMembersUpdated?: (updatedEmails: string[]) => void;
}

interface ManageGroupMembersContentProps {
  groupId: string;
  groupName?: string;
  onClose: () => void;
  onMembersUpdated?: (updatedEmails: string[]) => void;
}

function ManageGroupMembersContent({
  groupId,
  groupName,
  onClose,
  onMembersUpdated
}: ManageGroupMembersContentProps) {
  const { locale } = useLanguage();
  const isVi = locale === 'vi';

  const [studentEmails, setStudentEmails] = useState<string[]>([]);
  const [resolvedGroupName, setResolvedGroupName] = useState<string>(groupName || '');
  const [fetching, setFetching] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Add members state
  const [emailsInput, setEmailsInput] = useState<string>('');
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Deleting state per email
  const [deletingEmail, setDeletingEmail] = useState<string | null>(null);

  // Filter & UI states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Load group members and details
  useEffect(() => {
    let ignore = false;
    async function load() {
      if (!groupId) return;
      try {
        const res = await fetch(`/api/groups/${groupId}`);
        const data = await res.json();
        if (ignore) return;
        if (!res.ok) {
          throw new Error(data.error || 'Failed to fetch group details');
        }

        const grp = data.group;
        const emails: string[] = Array.isArray(grp?.studentEmails) ? grp.studentEmails : [];
        setStudentEmails(emails);
        if (grp?.name) {
          setResolvedGroupName(grp.name);
        }
      } catch (err: any) {
        if (ignore) return;
        console.error('Error fetching group members:', err);
        setFetchError(err?.message || (isVi ? 'Không thể tải danh sách thành viên' : 'Failed to load member list'));
      } finally {
        if (!ignore) {
          setFetching(false);
        }
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [groupId, isVi]);

  // Handle manual refresh
  const handleRefresh = async () => {
    if (!groupId) return;
    setFetching(true);
    setFetchError(null);

    try {
      const res = await fetch(`/api/groups/${groupId}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch group details');
      }

      const grp = data.group;
      const emails: string[] = Array.isArray(grp?.studentEmails) ? grp.studentEmails : [];
      setStudentEmails(emails);
      if (grp?.name) {
        setResolvedGroupName(grp.name);
      }
    } catch (err: any) {
      console.error('Error fetching group members:', err);
      setFetchError(err?.message || (isVi ? 'Không thể tải danh sách thành viên' : 'Failed to load member list'));
    } finally {
      setFetching(false);
    }
  };

  // Handle Add Members
  const handleAddMembers = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setActionSuccess(null);

    const parsedEmails = emailsInput
      .split(/[\n,;]+/)
      .map((em) => em.trim().toLowerCase())
      .filter((em) => em.length > 0 && em.includes('@'));

    if (parsedEmails.length === 0) {
      setActionError(
        isVi
          ? 'Vui lòng nhập ít nhất một địa chỉ email hợp lệ'
          : 'Please enter at least one valid email address'
      );
      return;
    }

    setIsAdding(true);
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
      setStudentEmails(updatedList);
      setEmailsInput('');
      setActionSuccess(
        isVi
          ? `Đã thêm thành công ${parsedEmails.length} học sinh vào nhóm!`
          : `Successfully added ${parsedEmails.length} student(s) to group!`
      );
      onMembersUpdated?.(updatedList);
    } catch (err: any) {
      console.error('Error adding members:', err);
      setActionError(err?.message || (isVi ? 'Đã xảy ra lỗi khi thêm học sinh' : 'Error adding students'));
    } finally {
      setIsAdding(false);
    }
  };

  // Handle Remove Member
  const handleRemoveMember = async (emailToRemove: string) => {
    if (deletingEmail) return;

    setActionError(null);
    setActionSuccess(null);
    setDeletingEmail(emailToRemove);

    try {
      const res = await fetch(`/api/groups/${groupId}/members?email=${encodeURIComponent(emailToRemove)}`, {
        method: 'DELETE'
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to remove student');
      }

      const updatedList: string[] = data.group?.studentEmails ?? studentEmails.filter((em) => em !== emailToRemove);
      setStudentEmails(updatedList);
      setActionSuccess(
        isVi
          ? `Đã xóa học sinh ${emailToRemove} khỏi nhóm`
          : `Removed student ${emailToRemove} from group`
      );
      onMembersUpdated?.(updatedList);
    } catch (err: any) {
      console.error('Error removing member:', err);
      setActionError(err?.message || (isVi ? 'Không thể xóa học sinh' : 'Error removing student'));
    } finally {
      setDeletingEmail(null);
    }
  };

  // Copy email helper
  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  // Copy all emails
  const handleCopyAll = () => {
    if (studentEmails.length === 0) return;
    handleCopy(studentEmails.join(', '), '__ALL__');
  };

  // Filtered members
  const filteredEmails = studentEmails.filter((em) =>
    !searchQuery.trim() || em.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div
      id="manage-group-members-modal-dialog"
      className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-gray-100 overflow-hidden my-8 flex flex-col max-h-[90vh]"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header with Gradient */}
      <div className="bg-gradient-to-r from-[#1E1B4B] to-[#312E81] text-white p-6 relative shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-gray-300 hover:text-white p-1 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/30 border border-indigo-400/30 flex items-center justify-center text-indigo-200 shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-bold">
                {isVi ? 'Quản Lý Thành Viên Nhóm' : 'Manage Group Members'}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/40 border border-indigo-300/30 text-indigo-100">
                {studentEmails.length} {isVi ? 'học sinh' : 'students'}
              </span>
            </div>
            <p className="text-xs text-indigo-200 mt-0.5 truncate max-w-md">
              {resolvedGroupName ? (
                <>
                  {isVi ? 'Nhóm:' : 'Cohort:'}{' '}
                  <span className="font-semibold text-white">{resolvedGroupName}</span>
                </>
              ) : (
                (isVi ? 'Thêm hoặc xóa email học sinh trong danh sách nhóm' : 'Add or remove enrolled student emails in this cohort')
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Modal Body */}
      <div className="p-6 space-y-5 overflow-y-auto flex-1">
        {/* Notifications */}
        {fetchError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{fetchError}</span>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1 text-[11px] text-rose-800 hover:underline cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{isVi ? 'Thử lại' : 'Retry'}</span>
            </button>
          </div>
        )}

        {actionError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {actionSuccess && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150">
            <Check className="w-4 h-4 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* Section 1: Add Members Form */}
        <form
          onSubmit={handleAddMembers}
          className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-3"
        >
          <div className="flex items-center justify-between">
            <label
              htmlFor="input-manage-emails"
              className="text-xs font-bold text-slate-800 flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#4F46E5]" />
              <span>{isVi ? 'Thêm Học Sinh Vào Nhóm' : 'Add Students to Cohort'}</span>
            </label>
            <span className="text-[11px] text-slate-500">
              {isVi ? 'Dán nhiều email cách nhau bằng dấu phẩy / xuống dòng' : 'Paste comma- or newline-separated emails'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <textarea
              id="input-manage-emails"
              rows={2}
              value={emailsInput}
              onChange={(e) => setEmailsInput(e.target.value)}
              placeholder={
                isVi
                  ? 'hocsinh1@gmail.com, hocsinh2@school.edu.vn...'
                  : 'student1@school.edu, student2@school.edu...'
              }
              disabled={isAdding}
              className="flex-1 px-3.5 py-2 text-xs sm:text-sm font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] text-slate-800 placeholder:text-slate-400 resize-none disabled:opacity-60"
            />
            <button
              id="btn-add-members-submit"
              type="submit"
              disabled={isAdding || !emailsInput.trim()}
              className="px-5 py-2.5 text-xs font-bold bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl shadow-xs transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 sm:self-stretch shrink-0"
            >
              {isAdding ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isVi ? 'Đang thêm...' : 'Adding...'}</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>{isVi ? 'Thêm' : 'Add'}</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Section 2: Enrolled Members List */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="input-search-members"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isVi ? 'Tìm kiếm email trong danh sách...' : 'Search student email...'}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] text-slate-800 placeholder:text-slate-400"
              />
            </div>

            {studentEmails.length > 0 && (
              <button
                id="btn-copy-all-members-emails"
                type="button"
                onClick={handleCopyAll}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-[#4F46E5] bg-slate-100 hover:bg-indigo-50 border border-slate-200 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                {copiedKey === '__ALL__' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700 font-bold">{isVi ? 'Đã sao chép!' : 'Copied!'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{isVi ? 'Sao chép tất cả email' : 'Copy All Emails'}</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* List container */}
          {fetching ? (
            <div className="p-10 flex flex-col items-center justify-center gap-2 border border-slate-100 rounded-2xl bg-slate-50/50">
              <Loader2 className="w-6 h-6 text-[#4F46E5] animate-spin" />
              <span className="text-xs text-slate-500 font-medium">
                {isVi ? 'Đang tải danh sách thành viên...' : 'Loading member list...'}
              </span>
            </div>
          ) : studentEmails.length === 0 ? (
            <div className="border border-dashed border-slate-200 rounded-2xl p-8 text-center bg-slate-50/40">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2">
                <Mail className="w-5 h-5" />
              </div>
              <p className="text-xs font-semibold text-slate-700">
                {isVi ? 'Nhóm chưa có học sinh nào' : 'No students in this cohort yet'}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {isVi
                  ? 'Nhập hoặc dán email học sinh ở khung trên để cấp quyền vào lớp.'
                  : 'Add student emails above to grant them group test access.'}
              </p>
            </div>
          ) : filteredEmails.length === 0 ? (
            <div className="border border-slate-200 rounded-2xl p-6 text-center bg-slate-50/40 text-xs text-slate-500">
              {isVi ? 'Không tìm thấy email nào khớp với từ khóa tìm kiếm.' : 'No student emails match your search query.'}
            </div>
          ) : (
            <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 max-h-72 overflow-y-auto bg-white shadow-2xs">
              {filteredEmails.map((email, idx) => {
                const isDeletingThis = deletingEmail === email;
                const isCopiedThis = copiedKey === email;

                return (
                  <div
                    key={email}
                    id={`group-member-row-${idx}`}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors text-xs group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 h-5 rounded-md bg-indigo-50 text-[#4F46E5] text-[10px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="font-mono text-slate-800 truncate select-all">
                        {email}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* Copy Single Email */}
                      <button
                        type="button"
                        onClick={() => handleCopy(email, email)}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        title={isVi ? 'Sao chép email' : 'Copy email'}
                      >
                        {isCopiedThis ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {/* Delete Single Email */}
                      <button
                        type="button"
                        disabled={Boolean(deletingEmail)}
                        onClick={() => handleRemoveMember(email)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                        title={isVi ? 'Xóa khỏi nhóm' : 'Remove from group'}
                      >
                        {isDeletingThis ? (
                          <Loader2 className="w-3.5 h-3.5 text-rose-600 animate-spin" />
                        ) : (
                          <UserMinus className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between shrink-0">
        <div className="text-[11px] text-slate-500 font-medium">
          {isVi
            ? `Hiển thị ${filteredEmails.length} / ${studentEmails.length} học sinh`
            : `Showing ${filteredEmails.length} of ${studentEmails.length} students`}
        </div>
        <button
          id="btn-manage-members-close"
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
        >
          {isVi ? 'Đóng' : 'Close'}
        </button>
      </div>
    </div>
  );
}

export function ManageGroupMembersModal({
  groupId,
  groupName,
  isOpen,
  onClose,
  onMembersUpdated
}: ManageGroupMembersModalProps) {
  if (!isOpen || !groupId) return null;

  return (
    <div
      id="manage-group-members-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
    >
      <ManageGroupMembersContent
        key={groupId}
        groupId={groupId}
        groupName={groupName}
        onClose={onClose}
        onMembersUpdated={onMembersUpdated}
      />
    </div>
  );
}
