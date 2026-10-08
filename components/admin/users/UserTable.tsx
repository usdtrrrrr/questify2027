'use client';

import { Search, Filter, Fingerprint, Clock, Trash2, ChevronLeft, ChevronRight, UserPlus, Users, School, GraduationCap, Pencil, ChevronDown } from 'lucide-react';
import { UserItem } from './types';
import { getRoleBadgeStyle } from './UserRoleBadge';
import { getStatusBadgeStyle } from './UserStatusBadge';
import { UserRoleSelect } from './UserRoleSelect';
import { UserStatusSelect } from './UserStatusSelect';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface UserTableProps {
  users: UserItem[];
  totalCount: number;
  loading: boolean;
  searchTerm: string;
  onSearchChange: (val: string) => void;
  selectedRole: string;
  onRoleFilterChange: (val: string) => void;
  selectedStatus?: string;
  onStatusFilterChange?: (val: string) => void;
  currentUserId?: string;
  actionLoading: string | null;
  onRoleSelect: (userId: string, newRole: string) => void;
  onStatusSelect?: (userId: string, newStatus: string) => void;
  onDeleteClick: (userId: string, email: string) => void;
  onEditClick?: (user: UserItem) => void;
  onCreateUserClick?: () => void;
  onBulkCreateClick?: () => void;
  page: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
}

export function UserTable({
  users,
  totalCount,
  loading,
  searchTerm,
  onSearchChange,
  selectedRole,
  onRoleFilterChange,
  selectedStatus = 'all',
  onStatusFilterChange,
  currentUserId,
  actionLoading,
  onRoleSelect,
  onStatusSelect,
  onDeleteClick,
  onEditClick,
  onCreateUserClick,
  onBulkCreateClick,
  page,
  totalPages,
  onPageChange
}: UserTableProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Controls Header */}
      <div className="p-6 border-b border-gray-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1E1B4B]">{t('admin.userManagement')}</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {t('admin.userManagementDesc')}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 sm:w-64">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder={t('admin.searchUsersPlaceholder')}
              className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all text-xs"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          {/* Role Filter Dropdown */}
          <div className="relative flex items-center gap-1.5 bg-gray-50 pl-3 pr-7 py-1.5 border border-gray-300 rounded-xl">
            <Filter className="w-3.5 h-3.5 text-gray-500 shrink-0" />
            <select
              value={selectedRole}
              onChange={(e) => onRoleFilterChange(e.target.value)}
              className="appearance-none bg-transparent text-xs font-semibold text-gray-700 outline-none cursor-pointer pr-1"
            >
              <option value="all">{t('admin.allRoles')}</option>
              <option value="user">{t('admin.studentsUsers')}</option>
              <option value="educator">{t('admin.educators')}</option>
              <option value="admin">{t('admin.admins')}</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 pointer-events-none absolute right-2" />
          </div>

          {/* Status Filter Dropdown */}
          {onStatusFilterChange && (
            <div className="relative flex items-center gap-1.5 bg-gray-50 pl-3 pr-7 py-1.5 border border-gray-300 rounded-xl">
              <select
                value={selectedStatus}
                onChange={(e) => onStatusFilterChange(e.target.value)}
                className="appearance-none bg-transparent text-xs font-semibold text-gray-700 outline-none cursor-pointer pr-1"
              >
                <option value="all">{t('admin.allStatuses')}</option>
                <option value="active">{t('admin.activeOnly')}</option>
                <option value="suspended">{t('admin.suspendedOnly')}</option>
                <option value="inactive">{t('admin.inactiveOnly')}</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 pointer-events-none absolute right-2" />
            </div>
          )}

          {/* Bulk Create User Button */}
          {onBulkCreateClick && (
            <button
              onClick={onBulkCreateClick}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer shrink-0"
            >
              <Users className="w-4 h-4" />
              <span>Tạo hàng loạt</span>
            </button>
          )}

          {/* Create User Button */}
          {onCreateUserClick && (
            <button
              onClick={onCreateUserClick}
              className="px-3.5 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t('admin.createUserBtn')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-600 font-bold text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4">{t('admin.accountProfile')}</th>
              <th className="px-6 py-4">{t('admin.schoolCohort')}</th>
              <th className="px-6 py-4">{t('admin.roleCol')}</th>
              <th className="px-6 py-4">{t('admin.statusCol')}</th>
              <th className="px-6 py-4">{t('admin.accountCreated')}</th>
              <th className="px-6 py-4 text-right">{t('admin.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-[#4F46E5] border-t-transparent rounded-full animate-spin"></span>
                    {t('admin.loadingUsers')}
                  </div>
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                  {t('admin.noUsersFound')}
                </td>
              </tr>
            ) : (
              users.map((user) => {
                const isCurrent = user._id === currentUserId;
                const isActionBusy = actionLoading === user._id;
                const initials = user.avatarInitials || user.email.substring(0, 2).toUpperCase();
                const userStatus = user.status || 'active';

                return (
                  <tr
                    key={user._id}
                    className={`hover:bg-gray-50/80 transition-colors ${
                      isCurrent ? 'bg-indigo-50/30' : ''
                    }`}
                  >
                    {/* Email and Profile */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 font-bold flex items-center justify-center text-xs border border-slate-200 shrink-0">
                          {initials}
                        </div>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#1E1B4B]">
                              {user.displayName || (user.username ? `@${user.username}` : user.email)}
                            </span>
                            {user.username && user.displayName && (
                              <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                                @{user.username}
                              </span>
                            )}
                            {isCurrent && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                                {t('nav.you')}
                              </span>
                            )}
                          </div>
                          {(user.displayName || user.username) && (
                            <span className="text-xs text-gray-500">{user.email}</span>
                          )}
                          <span className="text-[11px] text-gray-400 font-mono flex items-center gap-1 mt-0.5">
                            <Fingerprint className="w-3 h-3 text-gray-300" />
                            {user._id}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* School & Class Cohort */}
                    <td className="px-6 py-4">
                      {user.schoolName || user.gradeLevel || user.subjectSpecialty ? (
                        <div className="flex flex-col gap-1">
                          {user.schoolName && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                              <School className="w-3 h-3 text-indigo-500 shrink-0" />
                              {user.schoolName}
                            </span>
                          )}
                          {user.gradeLevel && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                              <GraduationCap className="w-3 h-3 text-emerald-500 shrink-0" />
                              {user.gradeLevel}
                            </span>
                          )}
                          {user.subjectSpecialty && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 font-medium">
                              Dept: {user.subjectSpecialty}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-300 italic">--</span>
                      )}
                    </td>

                    {/* Single Combined Role Column */}
                    <td className="px-6 py-4">
                      <UserRoleSelect
                        value={user.role}
                        disabled={isActionBusy}
                        loading={isActionBusy}
                        onChange={(newRole) => onRoleSelect(user._id, newRole)}
                      />
                    </td>

                    {/* Status Column */}
                    <td className="px-6 py-4">
                      {onStatusSelect ? (
                        <UserStatusSelect
                          value={userStatus}
                          disabled={isCurrent || isActionBusy}
                          loading={isActionBusy}
                          title={isCurrent ? t('admin.cannotChangeSelfStatus') || 'Cannot change your own account status' : undefined}
                          onChange={(newStatus) => onStatusSelect(user._id, newStatus)}
                        />
                      ) : (
                        <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg border ${getStatusBadgeStyle(userStatus).classes}`}>
                          {getStatusBadgeStyle(userStatus).label}
                        </span>
                      )}
                    </td>

                    {/* Created At */}
                    <td className="px-6 py-4 text-xs text-gray-500">
                      <div className="flex items-center gap-1.5" suppressHydrationWarning>
                        <Clock className="w-3.5 h-3.5 text-gray-400" />
                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })
                          : 'N/A'}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {onEditClick && (
                          <button
                            onClick={() => onEditClick(user)}
                            disabled={isActionBusy}
                            title={t('admin.editUserBtn')}
                            className="p-2 text-gray-500 hover:text-[#4F46E5] hover:bg-indigo-50 rounded-xl transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => onDeleteClick(user._id, user.email)}
                          disabled={isCurrent || isActionBusy}
                          title={isCurrent ? 'Cannot delete your own account' : 'Delete user account'}
                          className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* Pagination Footer */}
      <div className="p-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm bg-gray-50/50">
        <div className="text-gray-500 text-xs font-medium">
          Showing <span className="font-bold text-[#1E1B4B]">{users.length}</span> {t('common.of')}{' '}
          <span className="font-bold text-[#1E1B4B]">{totalCount}</span> accounts • {t('common.page')}{' '}
          <span className="font-bold text-[#1E1B4B]">{page}</span> {t('common.of')}{' '}
          <span className="font-bold text-[#1E1B4B]">{totalPages}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(Math.max(1, page - 1))}
            className="px-3 py-1.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-xs font-bold inline-flex items-center gap-1 shadow-2xs cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> {t('common.previous')}
          </button>
          <button
            disabled={page >= totalPages || loading}
            onClick={() => onPageChange(page + 1)}
            className="px-3 py-1.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-xs font-bold inline-flex items-center gap-1 shadow-2xs cursor-pointer"
          >
            {t('common.next')} <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
