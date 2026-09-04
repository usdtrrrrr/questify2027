'use client';

import { Search, Filter, Fingerprint, Clock, Trash2, ChevronLeft, ChevronRight, UserPlus, School, GraduationCap } from 'lucide-react';
import { UserItem } from './types';
import { UserRoleBadge } from './UserRoleBadge';

interface UserTableProps {
  users: UserItem[];
  totalCount: number;
  loading: boolean;
  searchTerm: string;
  onSearchChange: (val: string) => void;
  selectedRole: string;
  onRoleFilterChange: (val: string) => void;
  currentUserId?: string;
  actionLoading: string | null;
  onRoleSelect: (userId: string, newRole: string) => void;
  onDeleteClick: (userId: string, email: string) => void;
  onCreateUserClick?: () => void;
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
  currentUserId,
  actionLoading,
  onRoleSelect,
  onDeleteClick,
  onCreateUserClick,
  page,
  totalPages,
  onPageChange
}: UserTableProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Controls Header */}
      <div className="p-6 border-b border-gray-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1E1B4B]">User Management & Permissions</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Review user profiles, assign educator or administrative capabilities, and provision accounts with school templates.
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
              placeholder="Search email, name, school..."
              className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all text-xs"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          {/* Role Filter Dropdown */}
          <div className="relative flex items-center gap-1.5 bg-gray-50 px-3 py-1.5 border border-gray-300 rounded-xl">
            <Filter className="w-3.5 h-3.5 text-gray-500 shrink-0" />
            <select
              value={selectedRole}
              onChange={(e) => onRoleFilterChange(e.target.value)}
              className="bg-transparent text-xs font-semibold text-gray-700 outline-none cursor-pointer"
            >
              <option value="all">All Roles</option>
              <option value="user">Students / Users</option>
              <option value="educator">Educators</option>
              <option value="admin">Admins</option>
            </select>
          </div>

          {/* Create User Button */}
          {onCreateUserClick && (
            <button
              onClick={onCreateUserClick}
              className="px-3.5 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>Create User</span>
            </button>
          )}
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-600 font-bold text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4">Account Profile</th>
              <th className="px-6 py-4">School & Class Cohort</th>
              <th className="px-6 py-4">Current Role</th>
              <th className="px-6 py-4">Role Assignment</th>
              <th className="px-6 py-4">Account Created</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-[#4F46E5] border-t-transparent rounded-full animate-spin"></span>
                    Loading user accounts...
                  </div>
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                  No users found matching current filters.
                </td>
              </tr>
            ) : (
              users.map((user) => {
                const isCurrent = user._id === currentUserId;
                const isActionBusy = actionLoading === user._id;
                const initials = user.avatarInitials || user.email.substring(0, 2).toUpperCase();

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
                                You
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
                        <span className="text-xs text-gray-300 italic">Not specified</span>
                      )}
                    </td>

                    {/* Current Role Badge */}
                    <td className="px-6 py-4"><UserRoleBadge role={user.role} /></td>

                    {/* Role Selector Control */}
                    <td className="px-6 py-4">
                      <select
                        value={user.role}
                        disabled={isActionBusy}
                        onChange={(e) => onRoleSelect(user._id, e.target.value)}
                        className={`text-xs font-bold rounded-xl px-3 py-1.5 border outline-none cursor-pointer transition-all shadow-2xs ${
                          user.role === 'admin'
                            ? 'bg-purple-50 text-purple-800 border-purple-300 hover:bg-purple-100'
                            : user.role === 'educator'
                            ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                            : 'bg-indigo-50 text-indigo-800 border-indigo-300 hover:bg-indigo-100'
                        } ${isActionBusy ? 'opacity-50 cursor-wait' : ''}`}
                      >
                        <option value="user">User (Standard)</option>
                        <option value="educator">Educator (Test Author)</option>
                        <option value="admin">Administrator (Full Access)</option>
                      </select>
                    </td>

                    {/* Created At */}
                    <td className="px-6 py-4 text-xs text-gray-500">
                      <div className="flex items-center gap-1.5">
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
                      <div className="flex items-center justify-end gap-2">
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
          Showing <span className="font-bold text-[#1E1B4B]">{users.length}</span> of{' '}
          <span className="font-bold text-[#1E1B4B]">{totalCount}</span> accounts • Page{' '}
          <span className="font-bold text-[#1E1B4B]">{page}</span> of{' '}
          <span className="font-bold text-[#1E1B4B]">{totalPages}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(Math.max(1, page - 1))}
            className="px-3 py-1.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-xs font-bold inline-flex items-center gap-1 shadow-2xs cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Previous
          </button>
          <button
            disabled={page >= totalPages || loading}
            onClick={() => onPageChange(page + 1)}
            className="px-3 py-1.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-xs font-bold inline-flex items-center gap-1 shadow-2xs cursor-pointer"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
