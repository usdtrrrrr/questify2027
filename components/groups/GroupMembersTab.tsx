'use client';

import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Copy,
  Check,
  Trash2,
  Calendar,
  Award,
  BookOpen,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { GroupMemberItem } from '@/app/api/groups/[groupId]/details/route';
import { ModalShell } from '@/components/shared/ModalShell';

interface GroupMembersTabProps {
  groupId: string;
  groupName?: string;
  members: GroupMemberItem[];
  onOpenAddModal: () => void;
  onRefresh: () => void;
  isVi?: boolean;
}

export function GroupMembersTab({
  groupId,
  groupName,
  members,
  onOpenAddModal,
  onRefresh,
  isVi = true
}: GroupMembersTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [deletingMember, setDeletingMember] = useState<GroupMemberItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filteredMembers = members.filter((m) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q);
  });

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedEmail(key);
    setTimeout(() => setCopiedEmail(null), 1500);
  };

  const handleCopyAll = () => {
    if (members.length === 0) return;
    const all = members.map((m) => m.email).join(', ');
    handleCopy(all, '__ALL__');
  };

  const handleDeleteMember = async () => {
    if (!deletingMember) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      const res = await fetch(
        `/api/groups/${groupId}/members?email=${encodeURIComponent(deletingMember.email)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to remove member');
      }

      setDeletingMember(null);
      onRefresh();
    } catch (err: any) {
      console.error('Error removing member:', err);
      setDeleteError(err?.message || (isVi ? 'Không thể xóa học sinh' : 'Error removing student'));
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDateTime = (isoDate: string | null) => {
    if (!isoDate) return null;
    try {
      const d = new Date(isoDate);
      return d.toLocaleDateString(isVi ? 'vi-VN' : 'en-US', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return null;
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isVi ? 'Tìm học sinh theo tên, email...' : 'Search student by name, email...'}
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-2">
          {members.length > 0 && (
            <button
              type="button"
              onClick={handleCopyAll}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedEmail === '__ALL__' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700 font-bold">{isVi ? 'Đã sao chép' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>{isVi ? 'Sao chép tất cả email' : 'Copy All Emails'}</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAddModal}
            className="px-4 py-2 text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isVi ? 'Thêm học sinh' : 'Add Student'}</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-5 py-3 font-bold uppercase tracking-wider">{isVi ? 'Học sinh' : 'Student'}</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider">{isVi ? 'Email' : 'Email'}</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider">{isVi ? 'Đăng nhập cuối' : 'Last Login'}</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider text-center">{isVi ? 'Số bài đã làm' : 'Attempts'}</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider text-center">{isVi ? 'Điểm TB' : 'Avg Score'}</th>
                <th className="px-5 py-3 font-bold uppercase tracking-wider text-right">{isVi ? 'Thao tác' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400 italic">
                    {members.length === 0
                      ? (isVi ? 'Chưa có học sinh nào trong nhóm này' : 'No students enrolled in this cohort yet')
                      : (isVi ? 'Không tìm thấy học sinh phù hợp' : 'No students matching search query')}
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member, idx) => {
                  const lastLoginText = formatDateTime(member.lastLogin);

                  return (
                    <tr key={member.email} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                            {member.avatarInitials}
                          </span>
                          <div>
                            <div className="font-semibold text-slate-900 text-xs sm:text-sm">{member.name}</div>
                            {member.username && (
                              <div className="text-[11px] text-slate-400 font-mono">@{member.username}</div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-mono text-slate-600">
                        {member.email}
                      </td>

                      <td className="px-4 py-3.5">
                        {lastLoginText ? (
                          <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>{lastLoginText}</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            {isVi ? 'Chưa đăng nhập' : 'Never'}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 inline-flex items-center gap-1">
                          <BookOpen className="w-3 h-3 text-slate-500" />
                          <span>{member.totalAttempts}</span>
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        {member.averageScore !== null ? (
                          <span className={`px-2.5 py-0.5 rounded-md text-xs font-bold inline-flex items-center gap-1 ${
                            member.averageScore >= 70
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : member.averageScore >= 50
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}>
                            <Award className="w-3 h-3" />
                            <span>{member.averageScore}%</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">—</span>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopy(member.email, member.email)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            title={isVi ? 'Sao chép email' : 'Copy email'}
                          >
                            {copiedEmail === member.email ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingMember(member)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title={isVi ? 'Xóa khỏi nhóm' : 'Remove student'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Member Confirmation Modal */}
      {deletingMember && (
        <ModalShell
          isOpen={Boolean(deletingMember)}
          onClose={() => setDeletingMember(null)}
          title={isVi ? 'Xóa Học Sinh Khỏi Nhóm?' : 'Remove Student?'}
          icon={<Trash2 className="w-5 h-5 text-rose-600" />}
          maxWidth="sm"
          footer={
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingMember(null)}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                {isVi ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteMember}
                className="px-4 py-2 text-xs sm:text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isDeleting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isVi ? 'Xóa khỏi nhóm' : 'Confirm Remove'}</span>
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            {deleteError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{deleteError}</span>
              </div>
            )}
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {isVi ? (
                <>
                  Bạn có chắc muốn xóa học sinh <strong className="font-bold text-slate-900">{deletingMember.name}</strong> ({deletingMember.email}) khỏi nhóm không?
                </>
              ) : (
                <>
                  Are you sure you want to remove <strong className="font-bold text-slate-900">{deletingMember.name}</strong> from this cohort?
                </>
              )}
            </p>
          </div>
        </ModalShell>
      )}
    </div>
  );
}
