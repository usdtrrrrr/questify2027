'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  Shield,
  GraduationCap,
  User as UserIcon,
  Trash2,
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  Mail,
  Fingerprint
} from 'lucide-react';

interface UserItem {
  _id: string;
  email: string;
  role: 'admin' | 'educator' | 'user';
  createdAt?: string | Date;
}

export default function AdminUsersPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const currentUserId = (session?.user as any)?.id;

  const [users, setUsers] = useState<UserItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Status feedback banners
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1); // Reset to page 1 on new search
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const refetch = () => setRefreshTrigger((c) => c + 1);

  // Fetch users on query/role/page or refresh change
  useEffect(() => {
    let ignore = false;
    const roleParam = selectedRole !== 'all' ? `&role=${encodeURIComponent(selectedRole)}` : '';

    fetch(
      `/api/admin/users?search=${encodeURIComponent(debouncedSearch)}${roleParam}&page=${page}&limit=10`
    )
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (data.users) {
            setUsers(data.users);
            setTotalPages(data.pages || 1);
            setTotalCount(data.total || 0);
          } else {
            setFeedback({ type: 'error', message: data.error || 'Failed to load users' });
          }
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setFeedback({ type: 'error', message: err.message || 'Error fetching users' });
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [debouncedSearch, selectedRole, page, refreshTrigger]);

  const handleRoleChange = async (userId: string, newRole: string) => {
    if (userId === currentUserId) {
      const confirmed = window.confirm(
        'WARNING: You are about to change your own role. If you demote yourself from admin, you will lose access to this admin panel. Continue?'
      );
      if (!confirmed) {
        refetch(); // Re-fetch to reset dropdown state
        return;
      }
    }

    setActionLoading(userId);
    setFeedback(null);

    // Optimistically update UI
    setUsers((prev) =>
      prev.map((u) => (u._id === userId ? { ...u, role: newRole as 'admin' | 'educator' | 'user' } : u))
    );

    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole })
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error || 'Failed to update user role' });
        refetch(); // Revert on failure
      } else {
        setFeedback({
          type: 'success',
          message: `Role updated successfully to ${newRole.toUpperCase()}`
        });
        if (userId === currentUserId && newRole !== 'admin') {
          router.push('/');
        }
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error updating user role' });
      refetch();
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteUser = async (userId: string, email: string) => {
    if (userId === currentUserId) {
      alert('You cannot delete your own admin account.');
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete user account: ${email}?\nThis action cannot be undone.`
    );
    if (!confirmed) return;

    setActionLoading(userId);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE'
      });

      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: `User ${email} has been permanently deleted.` });
        refetch();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Failed to delete user account.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error deleting user.' });
    } finally {
      setActionLoading(null);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <Shield className="w-3.5 h-3.5" />
            Admin
          </span>
        );
      case 'educator':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <GraduationCap className="w-3.5 h-3.5" />
            Educator
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <UserIcon className="w-3.5 h-3.5" />
            Student / User
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview Metric Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          onClick={() => { setSelectedRole('all'); setPage(1); }}
          className={`p-5 bg-white rounded-2xl border transition-all cursor-pointer shadow-xs hover:border-indigo-300 ${
            selectedRole === 'all' ? 'border-[#4F46E5] ring-2 ring-indigo-100' : 'border-gray-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">All Accounts</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#1E1B4B] mt-2">{totalCount}</p>
          <p className="text-xs text-gray-400 mt-0.5">Matching current filters</p>
        </div>

        <div
          onClick={() => { setSelectedRole('educator'); setPage(1); }}
          className={`p-5 bg-white rounded-2xl border transition-all cursor-pointer shadow-xs hover:border-amber-300 ${
            selectedRole === 'educator' ? 'border-amber-500 ring-2 ring-amber-100' : 'border-gray-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">Educators</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2 font-medium">Can create & publish custom quizzes</p>
          <span className="text-xs font-bold text-amber-600 hover:underline mt-1 inline-block">Filter educators →</span>
        </div>

        <div
          onClick={() => { setSelectedRole('admin'); setPage(1); }}
          className={`p-5 bg-white rounded-2xl border transition-all cursor-pointer shadow-xs hover:border-rose-300 ${
            selectedRole === 'admin' ? 'border-rose-500 ring-2 ring-rose-100' : 'border-gray-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-700 uppercase tracking-wider">Administrators</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2 font-medium">Full platform control & access</p>
          <span className="text-xs font-bold text-rose-600 hover:underline mt-1 inline-block">Filter admins →</span>
        </div>
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-sm font-semibold flex items-center justify-between border animate-in fade-in duration-150 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-gray-400 hover:text-gray-600 p-1"
          >
            ×
          </button>
        </div>
      )}

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {/* Controls Header */}
        <div className="p-6 border-b border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#1E1B4B]">User Management & Permissions</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Review user profiles, assign educator or administrative capabilities, and manage account access.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-72">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search by email or keywords..."
                className="pl-10 pr-4 py-2.5 w-full border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none transition-all text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Role Filter Dropdown */}
            <div className="relative flex items-center gap-1.5 bg-gray-50 px-3 py-2 border border-gray-300 rounded-xl">
              <Filter className="w-4 h-4 text-gray-500 shrink-0" />
              <select
                value={selectedRole}
                onChange={(e) => {
                  setSelectedRole(e.target.value);
                  setPage(1);
                }}
                className="bg-transparent text-sm font-semibold text-gray-700 outline-none cursor-pointer"
              >
                <option value="all">All Roles</option>
                <option value="user">Students / Users</option>
                <option value="educator">Educators</option>
                <option value="admin">Admins</option>
              </select>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-600 font-bold text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">Account Profile</th>
                <th className="px-6 py-4">Current Role</th>
                <th className="px-6 py-4">Role Assignment</th>
                <th className="px-6 py-4">Account Created</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                    <div className="inline-flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-[#4F46E5] border-t-transparent rounded-full animate-spin"></span>
                      Loading user accounts...
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                    No users found matching current filters.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const isCurrent = user._id === currentUserId;
                  const isActionBusy = actionLoading === user._id;

                  return (
                    <tr
                      key={user._id}
                      className={`hover:bg-gray-50/80 transition-colors ${
                        isCurrent ? 'bg-indigo-50/30' : ''
                      }`}
                    >
                      {/* Email and Identifier */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 font-bold flex items-center justify-center text-xs border border-slate-200 shrink-0">
                            {user.email.substring(0, 2).toUpperCase()}
                          </div>
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#1E1B4B]">{user.email}</span>
                              {isCurrent && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                                  You
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-gray-400 font-mono flex items-center gap-1 mt-0.5">
                              <Fingerprint className="w-3 h-3 text-gray-300" />
                              {user._id}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Current Role Badge */}
                      <td className="px-6 py-4">{getRoleBadge(user.role)}</td>

                      {/* Role Selector Control */}
                      <td className="px-6 py-4">
                        <select
                          value={user.role}
                          disabled={isActionBusy}
                          onChange={(e) => handleRoleChange(user._id, e.target.value)}
                          className={`text-xs font-bold rounded-xl px-3 py-1.5 border outline-none cursor-pointer transition-all shadow-2xs ${
                            user.role === 'admin'
                              ? 'bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100'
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
                            onClick={() => handleDeleteUser(user._id, user.email)}
                            disabled={isCurrent || isActionBusy}
                            title={isCurrent ? 'Cannot delete your own account' : 'Delete user account'}
                            className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400"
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
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-xs font-bold inline-flex items-center gap-1 shadow-2xs"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Previous
            </button>
            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-xs font-bold inline-flex items-center gap-1 shadow-2xs"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
