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
  Check,
  X,
  Loader2,
  AlertCircle,
  LayoutGrid,
  Table as TableIcon,
  Shield,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useRouter } from 'next/navigation';
import { CreateEditGroupModal } from './CreateEditGroupModal';
import { ManageGroupMembersModal } from './ManageGroupMembersModal';
import { adminClientCache } from '@/lib/cache/adminClientCache';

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
  const router = useRouter();
  const { t, locale } = useLanguage();

  const [viewAll, setViewAll] = useState(isAdmin);
  const cacheKey = `groups:${isAdmin ? 'admin' : 'educator'}:${viewAll}`;
  const cachedData = adminClientCache.getData<GroupItem[]>(cacheKey);

  // Data & filters
  const [groups, setGroups] = useState<GroupItem[]>(() => cachedData || []);
  const [groupStatsMap, setGroupStatsMap] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(!cachedData && !adminClientCache.has(cacheKey));
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<GroupItem | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<GroupItem | null>(null);
  const [managingMembersGroup, setManagingMembersGroup] = useState<GroupItem | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const isVi = locale === 'vi';

  // Flash Notification helper
  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // 1. Load Groups on mount and filter changes
  useEffect(() => {
    let ignore = false;

    async function load() {
      const currentCache = adminClientCache.getData<GroupItem[]>(cacheKey);
      await Promise.resolve();
      if (ignore) return;
      if (currentCache) {
        setGroups(currentCache);
        setLoading(false);
      } else {
        setLoading(true);
      }

      try {
        const url = isAdmin && viewAll ? '/api/groups?all=true' : '/api/groups';
        const res = await fetch(url);
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Failed to fetch groups');
        }
        const data = await res.json();
        if (!ignore) {
          const loadedGroups = Array.isArray(data.groups) ? data.groups : [];
          adminClientCache.set(cacheKey, loadedGroups);
          setGroups(loadedGroups);
          setError(null);
        }

        // Fetch Cohort Metrics from Stats API
        try {
          const statsRes = await fetch('/api/groups/stats');
          if (statsRes.ok) {
            const statsData = await statsRes.json();
            if (!ignore && Array.isArray(statsData.groups)) {
              const map: Record<string, any> = {};
              for (const s of statsData.groups) {
                map[s.groupId] = s;
              }
              setGroupStatsMap(map);
            }
          }
        } catch {
          // ignore transient stats error
        }
      } catch (err: any) {
        if (!ignore) {
          console.error('Error loading groups:', err);
          setError(err?.message || (isVi ? 'Không thể tải danh sách nhóm' : 'Failed to load groups'));
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [isAdmin, viewAll, isVi, cacheKey]);

  // Refetch helper for action callbacks
  const fetchGroups = useCallback(async () => {
    try {
      const url = isAdmin && viewAll ? '/api/groups?all=true' : '/api/groups';
      const res = await fetch(url);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to fetch groups');
      }
      const data = await res.json();
      const loadedGroups = Array.isArray(data.groups) ? data.groups : [];
      adminClientCache.set(cacheKey, loadedGroups);
      setGroups(loadedGroups);
      setError(null);

      // Refresh Stats
      try {
        const statsRes = await fetch('/api/groups/stats');
        if (statsRes.ok) {
          const statsData = await statsRes.json();
          if (Array.isArray(statsData.groups)) {
            const map: Record<string, any> = {};
            for (const s of statsData.groups) {
              map[s.groupId] = s;
            }
            setGroupStatsMap(map);
          }
        }
      } catch {
        // ignore
      }
    } catch (err: any) {
      console.error('Error loading groups:', err);
      setError(err?.message || (isVi ? 'Không thể tải danh sách nhóm' : 'Failed to load groups'));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, viewAll, isVi, cacheKey]);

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

  // 3. Handlers for Create / Edit
  const handleOpenCreate = () => {
    setIsCreateOpen(true);
  };

  const handleOpenEdit = (group: GroupItem) => {
    setEditingGroup(group);
  };

  // 5. Handlers for Delete
  const handleDeleteConfirm = async () => {
    if (!deletingGroup) return;
    const groupId = getGroupId(deletingGroup);
    setDeleteSubmitting(true);
    try {
      const res = await fetch(`/api/groups/${groupId}`, {
        method: 'DELETE'
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete group');
      }

      adminClientCache.invalidatePrefix('groups:');
      showNotice('success', isVi ? 'Xóa nhóm thành công!' : 'Group deleted successfully!');
      setDeletingGroup(null);
      fetchGroups();
    } catch (err: any) {
      console.error('Error deleting group:', err);
      showNotice('error', err?.message || (isVi ? 'Lỗi khi xóa nhóm' : 'Error deleting group'));
    } finally {
      setDeleteSubmitting(false);
    }
  };

  // 6. Member Management — Navigates to the group details 3-tab view
  const handleOpenMembers = (group: GroupItem) => {
    const gid = getGroupId(group);
    if (!gid) return;
    router.push(isAdmin ? `/admin/groups/${gid}` : `/educator/groups/${gid}`);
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
                      {isVi ? 'Chế độ Quản trị' : 'Admin View'}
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

                  {/* Dòng chỉ số thống kê từ API (Đã làm/tổng, Điểm TB, Lượt 7 ngày) */}
                  {(() => {
                    const stat = groupStatsMap[groupId];
                    return (
                      <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                        <span title={isVi ? 'Số học sinh đã có bài nộp hoàn thành / Tổng số' : 'Completed / Total students'}>
                          {isVi ? 'Đã làm:' : 'Done:'}{' '}
                          <strong className="font-bold text-slate-800">
                            {stat ? `${stat.studentsCompleted}/${stat.totalMembers || memberCount}` : `0/${memberCount}`}
                          </strong>
                        </span>
                        <span className="text-slate-300">•</span>
                        <span title={isVi ? 'Điểm trung bình các bài thi' : 'Cohort Average Score'}>
                          {isVi ? 'Điểm TB:' : 'Avg:'}{' '}
                          <strong className="font-bold text-indigo-600">
                            {stat ? `${stat.averageScore}%` : '0%'}
                          </strong>
                        </span>
                        <span className="text-slate-300">•</span>
                        <span title={isVi ? 'Số lượt làm bài trong 7 ngày qua' : 'Attempts in last 7 days'}>
                          {isVi ? '7 ngày:' : '7d:'}{' '}
                          <strong className="font-bold text-slate-800">
                            {stat ? stat.attemptsLast7Days : 0} {isVi ? 'lượt' : ''}
                          </strong>
                        </span>
                      </div>
                    );
                  })()}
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
                  <th className="px-4 py-3.5 font-bold text-xs uppercase tracking-wider text-center">{isVi ? 'Tiến độ & Điểm TB' : 'Progress & Avg'}</th>
                  <th className="px-5 py-3.5 font-bold text-xs uppercase tracking-wider text-right">{isVi ? 'Thao tác' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredGroups.map((group) => {
                  const memberCount = group.studentCount ?? group.studentEmails?.length ?? 0;
                  const groupId = getGroupId(group);
                  const stat = groupStatsMap[groupId];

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
                          className="px-2.5 py-1 text-xs font-bold rounded-full bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Users className="w-3 h-3" />
                          <span>{memberCount}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <div className="text-xs">
                          <span className="font-semibold text-slate-800">
                            {isVi ? 'Đã làm:' : 'Done:'} {stat ? `${stat.studentsCompleted}/${stat.totalMembers || memberCount}` : `0/${memberCount}`}
                          </span>
                          <div className="text-[11px] text-indigo-600 font-bold">
                            {isVi ? 'Điểm TB:' : 'Avg:'} {stat ? `${stat.averageScore}%` : '0%'} • {isVi ? '7 ngày:' : '7d:'} {stat ? stat.attemptsLast7Days : 0}
                          </div>
                        </div>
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
      {/* MODAL 1 & 2: CREATE / EDIT GROUP */}
      {/* ========================================================================= */}
      <CreateEditGroupModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={(_group, msg) => {
          adminClientCache.invalidatePrefix('groups:');
          showNotice('success', msg);
          fetchGroups();
        }}
      />

      <CreateEditGroupModal
        isOpen={Boolean(editingGroup)}
        existingGroup={editingGroup}
        onClose={() => setEditingGroup(null)}
        onSuccess={(_group, msg) => {
          adminClientCache.invalidatePrefix('groups:');
          showNotice('success', msg);
          fetchGroups();
        }}
      />

      {/* ========================================================================= */}
      {/* MODAL 3: MANAGE MEMBERS */}
      {/* ========================================================================= */}
      {managingMembersGroup && (
        <ManageGroupMembersModal
          isOpen={Boolean(managingMembersGroup)}
          groupId={getGroupId(managingMembersGroup)}
          groupName={managingMembersGroup.name}
          onClose={() => setManagingMembersGroup(null)}
          onMembersUpdated={(_updatedEmails) => {
            adminClientCache.invalidatePrefix('groups:');
            fetchGroups();
          }}
        />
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
                disabled={deleteSubmitting}
                onClick={() => setDeletingGroup(null)}
                className="flex-1 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                {isVi ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={deleteSubmitting}
                onClick={handleDeleteConfirm}
                className="flex-1 px-4 py-2 text-xs sm:text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {deleteSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isVi ? 'Xác nhận xóa' : 'Confirm Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
