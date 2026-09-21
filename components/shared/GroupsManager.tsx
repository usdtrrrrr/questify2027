'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Users,
  Plus,
  Search,
  School,
  GraduationCap,
  Edit2,
  Trash2,
  UserPlus,
  UserMinus,
  Copy,
  Check,
  X,
  Loader2,
  AlertCircle,
  FolderPlus,
  LayoutGrid,
  Table as TableIcon,
  Shield,
  Clock,
  Sparkles,
  ArrowUpDown
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export interface GroupItem {
  id?: string;
  _id?: string;
  name: string;
  description?: string;
  schoolName?: string;
  gradeLevel?: string;
  studentEmails: string[];
  studentCount?: number;
  educatorId?: string;
  createdBy?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

interface GroupsManagerProps {
  isAdmin?: boolean;
}

export function GroupsManager({ isAdmin = false }: GroupsManagerProps) {
  const { t, locale } = useLanguage();

  // Data & filters
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewAll, setViewAll] = useState(isAdmin);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<GroupItem | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<GroupItem | null>(null);
  const [managingMembersGroup, setManagingMembersGroup] = useState<GroupItem | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    schoolName: '',
    gradeLevel: '',
    description: '',
    studentEmailsText: ''
  });
  const [submitting, setSubmitting] = useState(false);

  // Member management states
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [memberSubmitting, setMemberSubmitting] = useState(false);
  const [copiedEmailKey, setCopiedEmailKey] = useState<string | null>(null);

  const isVi = locale === 'vi';

  // Flash Notification helper
  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // 1. Fetch Groups
  const fetchGroups = useCallback(async () => {
    try {
      const url = isAdmin && viewAll ? '/api/groups?all=true' : '/api/groups';
      const res = await fetch(url);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to fetch groups');
      }
      const data = await res.json();
      setGroups(Array.isArray(data.groups) ? data.groups : []);
      setError(null);
    } catch (err: any) {
      console.error('Error loading groups:', err);
      setError(err?.message || (isVi ? 'Không thể tải danh sách nhóm' : 'Failed to load groups'));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, viewAll, isVi]);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        const url = isAdmin && viewAll ? '/api/groups?all=true' : '/api/groups';
        const res = await fetch(url);
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Failed to fetch groups');
        }
        const data = await res.json();
        if (isMounted) {
          setGroups(Array.isArray(data.groups) ? data.groups : []);
          setError(null);
        }
      } catch (err: any) {
        if (isMounted) {
          console.error('Error loading groups:', err);
          setError(err?.message || (isVi ? 'Không thể tải danh sách nhóm' : 'Failed to load groups'));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    load();

    return () => {
      isMounted = false;
    };
  }, [isAdmin, viewAll, isVi]);

  // 2. Filtered groups
  const filteredGroups = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return groups;
    return groups.filter((g) => {
      const nameMatch = g.name?.toLowerCase().includes(q);
      const schoolMatch = g.schoolName?.toLowerCase().includes(q);
      const gradeMatch = g.gradeLevel?.toLowerCase().includes(q);
      const descMatch = g.description?.toLowerCase().includes(q);
      const emailMatch = g.studentEmails?.some((em) => em.toLowerCase().includes(q));
      return nameMatch || schoolMatch || gradeMatch || descMatch || emailMatch;
    });
  }, [groups, searchQuery]);

  // Helper for ID
  const getGroupId = (g: GroupItem) => String(g.id || g._id || '');

  // 3. Handlers for Create
  const handleOpenCreate = () => {
    setFormData({
      name: '',
      schoolName: '',
      gradeLevel: '',
      description: '',
      studentEmailsText: ''
    });
    setIsCreateOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setSubmitting(true);
    try {
      const emails = formData.studentEmailsText
        .split(/[\n,;]+/)
        .map((em) => em.trim().toLowerCase())
        .filter((em) => em.length > 0);

      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          schoolName: formData.schoolName.trim(),
          gradeLevel: formData.gradeLevel.trim(),
          description: formData.description.trim(),
          studentEmails: emails
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create group');
      }

      showNotice('success', isVi ? 'Tạo nhóm thành công!' : 'Group created successfully!');
      setIsCreateOpen(false);
      fetchGroups();
    } catch (err: any) {
      console.error('Error creating group:', err);
      showNotice('error', err?.message || (isVi ? 'Lỗi khi tạo nhóm' : 'Error creating group'));
    } finally {
      setSubmitting(false);
    }
  };

  // 4. Handlers for Edit
  const handleOpenEdit = (group: GroupItem) => {
    setEditingGroup(group);
    setFormData({
      name: group.name || '',
      schoolName: group.schoolName || '',
      gradeLevel: group.gradeLevel || '',
      description: group.description || '',
      studentEmailsText: ''
    });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGroup || !formData.name.trim()) return;

    const groupId = getGroupId(editingGroup);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/groups/${groupId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          schoolName: formData.schoolName.trim(),
          gradeLevel: formData.gradeLevel.trim(),
          description: formData.description.trim()
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update group');
      }

      showNotice('success', isVi ? 'Cập nhật nhóm thành công!' : 'Group updated successfully!');
      setEditingGroup(null);
      fetchGroups();
    } catch (err: any) {
      console.error('Error updating group:', err);
      showNotice('error', err?.message || (isVi ? 'Lỗi khi cập nhật nhóm' : 'Error updating group'));
    } finally {
      setSubmitting(false);
    }
  };

  // 5. Handlers for Delete
  const handleDeleteConfirm = async () => {
    if (!deletingGroup) return;
    const groupId = getGroupId(deletingGroup);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/groups/${groupId}`, {
        method: 'DELETE'
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete group');
      }

      showNotice('success', isVi ? 'Xóa nhóm thành công!' : 'Group deleted successfully!');
      setDeletingGroup(null);
      fetchGroups();
    } catch (err: any) {
      console.error('Error deleting group:', err);
      showNotice('error', err?.message || (isVi ? 'Lỗi khi xóa nhóm' : 'Error deleting group'));
    } finally {
      setSubmitting(false);
    }
  };

  // 6. Member Management
  const handleOpenMembers = (group: GroupItem) => {
    setManagingMembersGroup(group);
    setNewMemberEmail('');
    setMemberSearch('');
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingMembersGroup || !newMemberEmail.trim()) return;

    const groupId = getGroupId(managingMembersGroup);
    const emailsToAdd = newMemberEmail
      .split(/[\n,;]+/)
      .map((em) => em.trim().toLowerCase())
      .filter((em) => em.length > 0);

    if (emailsToAdd.length === 0) return;

    setMemberSubmitting(true);
    try {
      const res = await fetch(`/api/groups/${groupId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emails: emailsToAdd })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to add member(s)');
      }

      // Update current modal state and groups list
      const updated = data.group;
      if (updated) {
        setManagingMembersGroup(updated);
        setGroups((prev) => prev.map((g) => (getGroupId(g) === groupId ? updated : g)));
      } else {
        await fetchGroups();
      }

      setNewMemberEmail('');
      showNotice(
        'success',
        isVi ? `Đã thêm ${emailsToAdd.length} học sinh vào nhóm!` : `Added ${emailsToAdd.length} student(s) to group!`
      );
    } catch (err: any) {
      console.error('Error adding member:', err);
      showNotice('error', err?.message || (isVi ? 'Lỗi khi thêm học sinh' : 'Error adding member'));
    } finally {
      setMemberSubmitting(false);
    }
  };

  const handleRemoveMember = async (emailToRemove: string) => {
    if (!managingMembersGroup) return;
    const groupId = getGroupId(managingMembersGroup);

    try {
      const res = await fetch(`/api/groups/${groupId}/members?email=${encodeURIComponent(emailToRemove)}`, {
        method: 'DELETE'
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to remove member');
      }

      const updated = data.group;
      if (updated) {
        setManagingMembersGroup(updated);
        setGroups((prev) => prev.map((g) => (getGroupId(g) === groupId ? updated : g)));
      } else {
        const nextEmails = (managingMembersGroup.studentEmails || []).filter((e) => e !== emailToRemove);
        const updatedLocal = {
          ...managingMembersGroup,
          studentEmails: nextEmails,
          studentCount: nextEmails.length
        };
        setManagingMembersGroup(updatedLocal);
        setGroups((prev) => prev.map((g) => (getGroupId(g) === groupId ? updatedLocal : g)));
      }

      showNotice('success', isVi ? `Đã xóa ${emailToRemove} khỏi nhóm` : `Removed ${emailToRemove} from group`);
    } catch (err: any) {
      console.error('Error removing member:', err);
      showNotice('error', err?.message || (isVi ? 'Lỗi khi xóa học sinh' : 'Error removing member'));
    }
  };

  const handleCopyAllEmails = () => {
    if (!managingMembersGroup || !managingMembersGroup.studentEmails?.length) return;
    const all = managingMembersGroup.studentEmails.join(', ');
    navigator.clipboard.writeText(all);
    setCopiedEmailKey('ALL');
    setTimeout(() => setCopiedEmailKey(null), 2000);
  };

  return (
    <div id="groups-manager-container" className="w-full space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div
          id="groups-toast-notification"
          className={`p-4 rounded-xl border flex items-center justify-between text-sm font-medium transition-all shadow-md ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {notification.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-gray-400 hover:text-gray-600 p-1"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0 shadow-2xs">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  {isVi ? 'Quản lý Nhóm & Lớp học' : 'Group & Cohort Management'}
                  {isAdmin && (
                    <span className="text-xs px-2 py-0.5 font-semibold bg-purple-50 text-purple-700 border border-purple-200 rounded-md inline-flex items-center gap-1">
                      <Shield className="w-3 h-3 text-purple-600" />
                      Admin View
                    </span>
                  )}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {isVi
                    ? 'Tổ chức học sinh theo lớp, trường và phân quyền truy cập đề thi riêng biệt'
                    : 'Organize students by class or institution and manage granular test access'}
                </p>
              </div>
            </div>
          </div>

          {/* Actions & Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && (
              <button
                id="btn-toggle-view-all"
                onClick={() => setViewAll(!viewAll)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-all inline-flex items-center gap-1.5 ${
                  viewAll
                    ? 'bg-purple-50 border-purple-200 text-purple-700 shadow-2xs hover:bg-purple-100'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                {viewAll
                  ? (isVi ? 'Đang xem: Tất cả nhóm (Admin)' : 'Viewing: All Groups')
                  : (isVi ? 'Xem tất cả nhóm' : 'View All Groups')}
              </button>
            )}

            <button
              id="btn-create-new-group"
              onClick={handleOpenCreate}
              className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs hover:shadow-sm transition-all inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{isVi ? 'Tạo nhóm mới' : 'Create New Group'}</span>
            </button>
          </div>
        </div>

        {/* Search & Layout View Switcher Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="input-search-groups"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isVi ? 'Tìm kiếm tên nhóm, trường, lớp hoặc email...' : 'Search by name, school, cohort or email...'}
              className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            <span className="text-xs font-medium text-slate-500">
              {filteredGroups.length} {isVi ? 'nhóm' : 'groups'}
            </span>
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <button
                id="btn-view-grid"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md text-xs transition-colors ${
                  viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                id="btn-view-table"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md text-xs transition-colors ${
                  viewMode === 'table' ? 'bg-white text-indigo-600 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Table view"
              >
                <TableIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center">
          <div className="flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-7 h-7 text-indigo-600 animate-spin" />
            <p className="text-sm font-medium text-slate-500">
              {isVi ? 'Đang tải danh sách nhóm...' : 'Loading groups...'}
            </p>
          </div>
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-rose-900">{error}</p>
          <button
            onClick={fetchGroups}
            className="mt-3 px-4 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-colors"
          >
            {isVi ? 'Thử lại' : 'Retry'}
          </button>
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-3">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            {searchQuery
              ? (isVi ? 'Không tìm thấy nhóm phù hợp' : 'No matching groups found')
              : (isVi ? 'Chưa có nhóm nào' : 'No groups created yet')}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            {searchQuery
              ? (isVi ? 'Hãy thử tìm kiếm với từ khóa khác' : 'Try adjusting your search criteria')
              : (isVi ? 'Bắt đầu bằng cách tạo nhóm hoặc lớp học đầu tiên của bạn' : 'Get started by creating your first student cohort or class')}
          </p>
          {!searchQuery && (
            <button
              onClick={handleOpenCreate}
              className="mt-4 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-2 transition-all shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>{isVi ? 'Tạo nhóm mới' : 'Create Group'}</span>
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredGroups.map((group) => {
            const memberCount = group.studentCount ?? group.studentEmails?.length ?? 0;
            const groupId = getGroupId(group);

            return (
              <div
                key={groupId}
                id={`group-card-${groupId}`}
                className="bg-white rounded-2xl border border-slate-200/90 hover:border-indigo-300 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between p-5 relative group"
              >
                <div>
                  {/* Card Header: Badges & Member Count */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {group.gradeLevel ? (
                        <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/80 inline-flex items-center gap-1">
                          <GraduationCap className="w-3 h-3 text-indigo-600" />
                          <span>{group.gradeLevel}</span>
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-slate-50 text-slate-600 border border-slate-200">
                          {isVi ? 'Chưa phân lớp' : 'General'}
                        </span>
                      )}

                      {group.schoolName && (
                        <span
                          className="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-slate-50 text-slate-700 border border-slate-200 truncate max-w-[140px] inline-flex items-center gap-1"
                          title={group.schoolName}
                        >
                          <School className="w-3 h-3 text-slate-500 shrink-0" />
                          <span className="truncate">{group.schoolName}</span>
                        </span>
                      )}
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100/70 text-indigo-800 border border-indigo-200 shrink-0 inline-flex items-center gap-1">
                      <Users className="w-3 h-3 text-indigo-600" />
                      <span>{memberCount}</span>
                    </span>
                  </div>

                  {/* Group Title & Description */}
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">
                    {group.name}
                  </h3>
                  {group.description ? (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {group.description}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400 italic mt-1">
                      {isVi ? 'Không có mô tả thêm' : 'No description provided'}
                    </p>
                  )}
                </div>

                {/* Card Footer & Action Buttons */}
                <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    id={`btn-manage-members-${groupId}`}
                    onClick={() => handleOpenMembers(group)}
                    className="px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50/80 hover:bg-indigo-100 rounded-lg transition-colors inline-flex items-center gap-1.5"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>{isVi ? 'Thành viên' : 'Members'} ({memberCount})</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      id={`btn-edit-group-${groupId}`}
                      onClick={() => handleOpenEdit(group)}
                      className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      title={isVi ? 'Sửa thông tin nhóm' : 'Edit group'}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      id={`btn-delete-group-${groupId}`}
                      onClick={() => setDeletingGroup(group)}
                      className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      title={isVi ? 'Xóa nhóm' : 'Delete group'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-5 py-3.5 font-bold text-xs uppercase tracking-wider">{isVi ? 'Tên Nhóm' : 'Group Name'}</th>
                  <th className="px-4 py-3.5 font-bold text-xs uppercase tracking-wider">{isVi ? 'Trường / Đơn vị' : 'School / Institution'}</th>
                  <th className="px-4 py-3.5 font-bold text-xs uppercase tracking-wider">{isVi ? 'Lớp / Khối' : 'Class / Grade'}</th>
                  <th className="px-4 py-3.5 font-bold text-xs uppercase tracking-wider text-center">{isVi ? 'Học sinh' : 'Students'}</th>
                  <th className="px-5 py-3.5 font-bold text-xs uppercase tracking-wider text-right">{isVi ? 'Thao tác' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredGroups.map((group) => {
                  const memberCount = group.studentCount ?? group.studentEmails?.length ?? 0;
                  const groupId = getGroupId(group);

                  return (
                    <tr key={groupId} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{group.name}</div>
                        {group.description && (
                          <div className="text-xs text-slate-400 truncate max-w-xs">{group.description}</div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {group.schoolName ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                            <School className="w-3.5 h-3.5 text-slate-400" />
                            {group.schoolName}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 italic">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {group.gradeLevel ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                            <GraduationCap className="w-3 h-3 text-indigo-600" />
                            {group.gradeLevel}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 italic">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <button
                          onClick={() => handleOpenMembers(group)}
                          className="px-2.5 py-1 text-xs font-bold rounded-full bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors inline-flex items-center gap-1"
                        >
                          <Users className="w-3 h-3" />
                          <span>{memberCount}</span>
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenMembers(group)}
                            className="px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-colors"
                          >
                            {isVi ? 'Thành viên' : 'Members'}
                          </button>
                          <button
                            onClick={() => handleOpenEdit(group)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title={isVi ? 'Sửa' : 'Edit'}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeletingGroup(group)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title={isVi ? 'Xóa' : 'Delete'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: CREATE GROUP */}
      {/* ========================================================================= */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-100/80 text-indigo-600 flex items-center justify-center">
                  <FolderPlus className="w-4 h-4" />
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  {isVi ? 'Tạo Nhóm / Lớp Học Mới' : 'Create New Group / Cohort'}
                </h2>
              </div>
              <button
                onClick={() => !submitting && setIsCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {isVi ? 'Tên Nhóm / Lớp *' : 'Group Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder={isVi ? 'Ví dụ: Lớp 10A1, Ôn thi HSG Tin học...' : 'e.g., Grade 10-A, Physics Olympiad...'}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    {isVi ? 'Trường / Đơn vị' : 'School / Institution'}
                  </label>
                  <input
                    type="text"
                    value={formData.schoolName}
                    onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                    placeholder={isVi ? 'Ví dụ: THPT Chuyên...' : 'e.g., Oakridge Academy'}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    {isVi ? 'Khối / Lớp' : 'Class / Grade'}
                  </label>
                  <input
                    type="text"
                    value={formData.gradeLevel}
                    onChange={(e) => setFormData({ ...formData, gradeLevel: e.target.value })}
                    placeholder={isVi ? 'Ví dụ: 10, 11, K24...' : 'e.g., 10th Grade, Cohort 2026'}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {isVi ? 'Mô tả (Tùy chọn)' : 'Description (Optional)'}
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder={isVi ? 'Ghi chú mục đích của nhóm hoặc lịch học...' : 'Notes about this cohort...'}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {isVi ? 'Email Học sinh Ban đầu (Tùy chọn)' : 'Initial Student Emails (Optional)'}
                </label>
                <textarea
                  rows={3}
                  value={formData.studentEmailsText}
                  onChange={(e) => setFormData({ ...formData, studentEmailsText: e.target.value })}
                  placeholder={isVi ? 'Nhập danh sách email (cách nhau bởi dấu phẩy, dấu chấm phẩy hoặc xuống dòng)...' : 'Enter student emails separated by comma or newlines...'}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 resize-none"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  {isVi
                    ? 'Bạn cũng có thể thêm/bớt học sinh bất cứ lúc nào qua nút "Thành viên".'
                    : 'You can also add or remove members later via the Manage Members tool.'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  {isVi ? 'Hủy' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors inline-flex items-center gap-2 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isVi ? 'Tạo nhóm' : 'Create Group'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: EDIT GROUP */}
      {/* ========================================================================= */}
      {editingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-100/80 text-indigo-600 flex items-center justify-center">
                  <Edit2 className="w-4 h-4" />
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  {isVi ? 'Sửa Thông Tin Nhóm' : 'Edit Group Details'}
                </h2>
              </div>
              <button
                onClick={() => !submitting && setEditingGroup(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {isVi ? 'Tên Nhóm / Lớp *' : 'Group Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    {isVi ? 'Trường / Đơn vị' : 'School / Institution'}
                  </label>
                  <input
                    type="text"
                    value={formData.schoolName}
                    onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    {isVi ? 'Khối / Lớp' : 'Class / Grade'}
                  </label>
                  <input
                    type="text"
                    value={formData.gradeLevel}
                    onChange={(e) => setFormData({ ...formData, gradeLevel: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {isVi ? 'Mô tả' : 'Description'}
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 resize-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setEditingGroup(null)}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  {isVi ? 'Hủy' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors inline-flex items-center gap-2 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isVi ? 'Lưu thay đổi' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: MANAGE MEMBERS */}
      {/* ========================================================================= */}
      {managingMembersGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-100/80 text-indigo-600 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <span>{managingMembersGroup.name}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-indigo-100 text-indigo-800">
                      {managingMembersGroup.studentEmails?.length || 0} {isVi ? 'học sinh' : 'students'}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    {isVi ? 'Thêm hoặc xóa email học sinh trong nhóm' : 'Add or remove enrolled student emails'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setManagingMembersGroup(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              {/* Add Member Form */}
              <form onSubmit={handleAddMember} className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4 space-y-3">
                <label className="block text-xs font-bold text-indigo-950 uppercase tracking-wider">
                  {isVi ? 'Thêm học sinh mới vào nhóm' : 'Add Students to Group'}
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    placeholder={isVi ? 'Nhập email học sinh (hoặc nhiều email cách nhau bởi dấu phẩy)...' : 'Enter student email(s) separated by commas...'}
                    className="flex-1 px-3.5 py-2 text-xs sm:text-sm bg-white border border-indigo-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                  />
                  <button
                    type="submit"
                    disabled={memberSubmitting || !newMemberEmail.trim()}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-2xs transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
                  >
                    {memberSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                    <span>{isVi ? 'Thêm vào nhóm' : 'Add Member'}</span>
                  </button>
                </div>
              </form>

              {/* Members List Section */}
              <div>
                <div className="flex items-center justify-between gap-3 mb-2.5">
                  <div className="relative flex-1 max-w-xs">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder={isVi ? 'Lọc email trong danh sách...' : 'Filter members...'}
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                    />
                  </div>

                  {(managingMembersGroup.studentEmails?.length || 0) > 0 && (
                    <button
                      type="button"
                      onClick={handleCopyAllEmails}
                      className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-indigo-600 bg-slate-100 hover:bg-indigo-50 border border-slate-200 rounded-lg transition-colors inline-flex items-center gap-1"
                    >
                      {copiedEmailKey === 'ALL' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700 font-semibold">{isVi ? 'Đã sao chép!' : 'Copied!'}</span>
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

                {/* Member items */}
                {(!managingMembersGroup.studentEmails || managingMembersGroup.studentEmails.length === 0) ? (
                  <div className="border border-dashed border-slate-200 rounded-xl p-8 text-center bg-slate-50/50">
                    <p className="text-xs text-slate-500">
                      {isVi ? 'Chưa có học sinh nào trong nhóm này.' : 'No students in this group yet.'}
                    </p>
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl max-h-64 overflow-y-auto divide-y divide-slate-100">
                    {managingMembersGroup.studentEmails
                      .filter((email) => !memberSearch || email.toLowerCase().includes(memberSearch.toLowerCase().trim()))
                      .map((email) => (
                        <div
                          key={email}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors text-xs"
                        >
                          <div className="font-mono text-slate-800 truncate select-all">{email}</div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(email);
                                setCopiedEmailKey(email);
                                setTimeout(() => setCopiedEmailKey(null), 1500);
                              }}
                              className="p-1 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-200/60 transition-colors"
                              title="Copy email"
                            >
                              {copiedEmailKey === email ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(email)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors"
                              title={isVi ? 'Xóa học sinh này khỏi nhóm' : 'Remove student'}
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setManagingMembersGroup(null)}
                className="px-4 py-2 text-xs sm:text-sm font-semibold bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl transition-colors"
              >
                {isVi ? 'Đóng' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: DELETE GROUP CONFIRMATION */}
      {/* ========================================================================= */}
      {deletingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-5 h-5" />
            </div>

            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">
                {isVi ? 'Xác nhận xóa nhóm?' : 'Delete Group?'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
                {isVi ? (
                  <>
                    Bạn có chắc chắn muốn xóa nhóm <strong className="text-slate-800 font-semibold">{deletingGroup.name}</strong> không? Các bài thi đang gán cho nhóm này sẽ không còn liên kết với nhóm sau khi xóa.
                  </>
                ) : (
                  <>
                    Are you sure you want to delete <strong className="text-slate-800 font-semibold">{deletingGroup.name}</strong>? Any test access linked specifically to this group will no longer apply.
                  </>
                )}
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setDeletingGroup(null)}
                className="flex-1 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                {isVi ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleDeleteConfirm}
                className="flex-1 px-4 py-2 text-xs sm:text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isVi ? 'Xác nhận xóa' : 'Confirm Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
