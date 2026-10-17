'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Shield, 
  UserPlus, 
  Trash2, 
  X, 
  Loader2, 
  Search, 
  Check, 
  Users, 
  User, 
  GraduationCap, 
  School, 
  ChevronDown, 
  ChevronUp, 
  PlusCircle,
  BookOpen,
  Key
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface AllowedUser {
  _id: string;
  email: string;
  role: string;
  displayName?: string;
}

interface CandidateUser {
  _id: string;
  email: string;
  role: string;
  displayName?: string;
}

export interface AllowedGroup {
  _id?: string;
  id: string;
  name: string;
  schoolName?: string;
  gradeLevel?: string;
  studentEmails?: string[];
  studentCount?: number;
  description?: string;
}

interface ManageAccessModalProps {
  test: { 
    id?: string; 
    _id?: string; 
    title: string;
    allowedUsers?: string[];
    allowedGroupIds?: string[];
    allowedGroups?: string[];
    accessCode?: string;
    passcode?: string;
  };
  isOpen: boolean;
  onClose: () => void;
  onAllowedUsersUpdated?: (allowedUserIds: string[]) => void;
  onAllowedGroupsUpdated?: (allowedGroupIds: string[]) => void;
  onPasscodeUpdated?: (newCode: string) => void;
  initialTab?: "passcode" | "users" | "groups";
  apiEndpoint?: string; // e.g. /api/educator/tests/[id]/access or /api/admin/tests/[id]/access
}

export function ManageAccessModal({
  test,
  isOpen,
  onClose,
  onAllowedUsersUpdated,
  onAllowedGroupsUpdated,
  apiEndpoint
}: ManageAccessModalProps) {
  const { locale } = useLanguage();
  const isVi = locale === 'vi';

  const [activeTab, setActiveTab] = useState<'users' | 'groups'>('users');

  // Individual Users state
  const [allowedUsers, setAllowedUsers] = useState<AllowedUser[]>([]);
  const [allowedLoading, setAllowedLoading] = useState(true);
  const [newEmail, setNewEmail] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [accessSuccess, setAccessSuccess] = useState<string | null>(null);

  // User Search / Picker state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CandidateUser[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Groups & Cohorts state
  const [allowedGroups, setAllowedGroups] = useState<AllowedGroup[]>([]);
  const [availableGroups, setAvailableGroups] = useState<AllowedGroup[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [groupSearchQuery, setGroupSearchQuery] = useState('');
  const [showGroupPicker, setShowGroupPicker] = useState(false);
  const [expandedGroupIds, setExpandedGroupIds] = useState<Set<string>>(new Set());
  const groupContainerRef = useRef<HTMLDivElement>(null);

  const endpoint = apiEndpoint || `/api/educator/tests/${test._id || test.id}/access`;
  const usersApiEndpoint = endpoint.includes('/admin/') ? '/api/admin/users' : '/api/educator/users';

  // Fetch allowed users and allowed groups on modal open
  useEffect(() => {
    if (!isOpen || !test) return;

    let ignore = false;

    fetch(endpoint)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (Array.isArray(data.allowedUsers)) {
            setAllowedUsers(data.allowedUsers);
          }
          if (Array.isArray(data.allowedGroups)) {
            setAllowedGroups(data.allowedGroups);
          }
          if (data.error) {
            setAccessError(data.error);
          }
          setAllowedLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setAccessError(err.message || 'Failed to load access list.');
          setAllowedLoading(false);
        }
      });

    // Also fetch available cohorts/groups
    fetch('/api/groups?all=true')
      .then((res) => res.json())
      .then((data) => {
        if (!ignore && Array.isArray(data.groups)) {
          setAvailableGroups(data.groups);
        }
      })
      .catch((err) => {
        console.warn('Error fetching available groups:', err);
      })
      .finally(() => {
        if (!ignore) setGroupsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [isOpen, test, endpoint]);

  // Search users with debounce
  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      let ignore = false;
      const term = searchQuery.trim();

      fetch(`${usersApiEndpoint}?search=${encodeURIComponent(term)}&limit=10`)
        .then((res) => res.json())
        .then((data) => {
          if (!ignore && data.users) {
            setSearchResults(data.users);
          }
        })
        .catch(() => {
          if (!ignore) setSearchResults([]);
        })
        .finally(() => {
          if (!ignore) setSearchLoading(false);
        });

      return () => {
        ignore = true;
      };
    }, 200);

    return () => clearTimeout(timer);
  }, [isOpen, searchQuery, usersApiEndpoint]);

  // Handle click outside to dismiss popovers
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowPicker(false);
      }
      if (groupContainerRef.current && !groupContainerRef.current.contains(event.target as Node)) {
        setShowGroupPicker(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter available candidate groups based on group search query
  const filteredAvailableGroups = useMemo(() => {
    const q = groupSearchQuery.trim().toLowerCase();
    if (!q) return availableGroups;
    return availableGroups.filter((g) => {
      return (
        g.name.toLowerCase().includes(q) ||
        (g.schoolName && g.schoolName.toLowerCase().includes(q)) ||
        (g.gradeLevel && g.gradeLevel.toLowerCase().includes(q))
      );
    });
  }, [availableGroups, groupSearchQuery]);

  // Set of assigned group IDs for quick lookup
  const assignedGroupIds = useMemo(() => {
    return new Set(allowedGroups.map((g) => g.id || g._id || ''));
  }, [allowedGroups]);

  const handleAddEmail = async (emailToAdd: string) => {
    const targetEmail = emailToAdd.trim();
    if (!targetEmail) return;

    setActionLoading(true);
    setAccessError(null);
    setAccessSuccess(null);

    try {
      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add', email: targetEmail })
      });

      const data = await res.json();
      if (res.ok) {
        setAllowedUsers(data.allowedUsers || []);
        if (data.allowedGroups) setAllowedGroups(data.allowedGroups);
        setNewEmail('');
        setSearchQuery('');
        setShowPicker(false);
        setAccessSuccess(`Added access for ${targetEmail}`);
        if (onAllowedUsersUpdated && data.allowedUserIds) {
          onAllowedUsersUpdated(data.allowedUserIds);
        }
      } else {
        setAccessError(data.error || 'Failed to add user.');
      }
    } catch (err: any) {
      setAccessError(err.message || 'Network error adding user.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleAddEmail(newEmail);
  };

  const handleRemoveUser = async (userId: string, email: string) => {
    setActionLoading(true);
    setAccessError(null);
    setAccessSuccess(null);

    try {
      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'remove', userId, email })
      });

      const data = await res.json();
      if (res.ok) {
        setAllowedUsers(data.allowedUsers || []);
        if (data.allowedGroups) setAllowedGroups(data.allowedGroups);
        setAccessSuccess(`Removed access for ${email}`);
        if (onAllowedUsersUpdated && data.allowedUserIds) {
          onAllowedUsersUpdated(data.allowedUserIds);
        }
      } else {
        setAccessError(data.error || 'Failed to remove user.');
      }
    } catch (err: any) {
      setAccessError(err.message || 'Network error removing user.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddGroup = async (groupId: string, groupName: string) => {
    if (!groupId) return;
    setActionLoading(true);
    setAccessError(null);
    setAccessSuccess(null);

    try {
      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'addGroup', groupId })
      });

      const data = await res.json();
      if (res.ok) {
        setAllowedGroups(data.allowedGroups || []);
        if (data.allowedUsers) setAllowedUsers(data.allowedUsers);
        setGroupSearchQuery('');
        setShowGroupPicker(false);
        setAccessSuccess(`Assigned test access to group "${groupName}".`);
        if (onAllowedGroupsUpdated && data.allowedGroupIds) {
          onAllowedGroupsUpdated(data.allowedGroupIds);
        }
      } else {
        setAccessError(data.error || 'Failed to assign group.');
      }
    } catch (err: any) {
      setAccessError(err.message || 'Network error assigning group.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveGroup = async (groupId: string, groupName: string) => {
    setActionLoading(true);
    setAccessError(null);
    setAccessSuccess(null);

    try {
      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'removeGroup', groupId })
      });

      const data = await res.json();
      if (res.ok) {
        setAllowedGroups(data.allowedGroups || []);
        if (data.allowedUsers) setAllowedUsers(data.allowedUsers);
        setAccessSuccess(`Removed access for group "${groupName}".`);
        if (onAllowedGroupsUpdated && data.allowedGroupIds) {
          onAllowedGroupsUpdated(data.allowedGroupIds);
        }
      } else {
        setAccessError(data.error || 'Failed to remove group.');
      }
    } catch (err: any) {
      setAccessError(err.message || 'Network error removing group.');
    } finally {
      setActionLoading(false);
    }
  };

  const toggleExpandGroup = (id: string) => {
    setExpandedGroupIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !test) return null;

  const totalRestrictions = allowedUsers.length + allowedGroups.length;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" 
      id="manage-access-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div 
        className="bg-white rounded-2xl p-6 max-w-xl w-full shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-150 relative max-h-[92vh] flex flex-col"
        id="manage-access-modal-content"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-3 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <Shield className="w-4 h-4" />
              </div>
              <h3 className="text-xl font-bold text-[#1E1B4B]">
                {isVi ? 'Quản lý quyền truy cập' : 'Manage Access'}
              </h3>
            </div>
            <p className="text-xs text-gray-500 mt-1 font-mono">
              {test.title} {test.id ? `(${test.id})` : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            id="close-access-modal-btn"
            className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Rule Banner */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 mb-3 text-xs text-slate-600 leading-relaxed shrink-0">
          {totalRestrictions === 0 ? (
            <p>
              <span className="font-bold text-slate-800">{isVi ? 'Quy tắc:' : 'Rule:'}</span>{' '}
              {isVi ? (
                <>
                  Khi chưa gán tài khoản hoặc nhóm nào, bài thi được mở{' '}
                  <span className="font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                    Công khai
                  </span>{' '}
                  cho mọi người dùng đăng nhập. Thêm tài khoản hoặc nhóm sẽ giới hạn quyền chỉ dành riêng cho những đối tượng được chọn.
                </>
              ) : (
                <>
                  When no users or groups are assigned, this test is{' '}
                  <span className="font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                    Public
                  </span>{' '}
                  to all signed-in users. Adding users or groups restricts access exclusively to those selected accounts and class members.
                </>
              )}
            </p>
          ) : (
            <div className="space-y-1.5">
              <p>
                <span className="font-bold text-indigo-900">{isVi ? 'Giới hạn truy cập:' : 'Restricted Access:'}</span>{' '}
                {isVi ? (
                  <>
                    Bài thi đang được cấp quyền cho <span className="font-bold text-indigo-700">{allowedUsers.length} tài khoản</span> và thành viên của{' '}
                    <span className="font-bold text-indigo-700">{allowedGroups.length} nhóm / lớp</span>.
                  </>
                ) : (
                  <>
                    This test is restricted to <span className="font-bold text-indigo-700">{allowedUsers.length} individual user(s)</span> and members of{' '}
                    <span className="font-bold text-indigo-700">{allowedGroups.length} assigned group(s)</span>.
                  </>
                )}
              </p>
              <p className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200/80 rounded-lg px-2.5 py-1.5" id="manage-access-conflict-warning">
                {isVi
                  ? 'Lưu ý: Khi có danh sách tài khoản hoặc nhóm được gán, hệ thống tự động bỏ qua cờ Công khai (Public) — chỉ người dùng trong danh sách, nhóm, tác giả và Admin mới được vào.'
                  : 'Note: When users or groups are assigned, the Public flag is ignored — only listed users, group members, the creator, and Admins can access this test.'}
              </p>
            </div>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-200 mb-3 shrink-0 gap-1" id="access-tabs">
          <button
            type="button"
            id="tab-accounts"
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all ${
              activeTab === 'users'
                ? 'border-[#4F46E5] text-[#4F46E5]'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>{isVi ? 'Tài khoản cá nhân' : 'Individual Accounts'}</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
              activeTab === 'users' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-600'
            }`}>
              {allowedUsers.length}
            </span>
          </button>

          <button
            type="button"
            id="tab-groups"
            onClick={() => setActiveTab('groups')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 transition-all ${
              activeTab === 'groups'
                ? 'border-[#4F46E5] text-[#4F46E5]'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{isVi ? 'Nhóm & Lớp học' : 'Groups & Cohorts'}</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
              activeTab === 'groups' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-600'
            }`}>
              {allowedGroups.length}
            </span>
          </button>
        </div>

        {accessError && (
          <div className="mb-3 p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl flex items-center justify-between shrink-0">
            <span>{accessError}</span>
            <button onClick={() => setAccessError(null)} className="text-red-400 hover:text-red-600">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {accessSuccess && (
          <div className="mb-3 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold rounded-xl flex items-center justify-between shrink-0">
            <span>{accessSuccess}</span>
            <button onClick={() => setAccessSuccess(null)} className="text-emerald-400 hover:text-emerald-600">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* TAB 1: INDIVIDUAL ACCOUNTS */}
        {activeTab === 'users' && (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Add / Pick User Section */}
            <div className="mb-3 relative shrink-0" ref={searchContainerRef}>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-600">
                  {isVi ? 'Thêm người dùng bằng Email hoặc tìm kiếm' : 'Add User by Email or Pick from Search'}
                </label>
                <button
                  type="button"
                  id="toggle-user-picker-btn"
                  onClick={() => {
                    setShowPicker((prev) => !prev);
                    if (!showPicker) setSearchQuery('');
                  }}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
                >
                  <Users className="w-3.5 h-3.5" />
                  {isVi ? (showPicker ? 'Ẩn danh sách tìm' : 'Duyệt / Chọn người dùng') : (showPicker ? 'Hide User Picker' : 'Browse / Pick Users')}
                </button>
              </div>

              <form onSubmit={handleFormSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="email"
                    id="input-add-user-email"
                    placeholder={isVi ? 'Nhập email hoặc tìm kiếm tên/email...' : 'Type email or search user name/email...'}
                    value={newEmail}
                    onFocus={() => setShowPicker(true)}
                    onChange={(e) => {
                      setNewEmail(e.target.value);
                      setSearchQuery(e.target.value);
                      setShowPicker(true);
                    }}
                    disabled={actionLoading}
                    className="w-full pl-9 pr-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none disabled:bg-gray-50"
                  />
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                </div>

                <button
                  type="submit"
                  id="btn-add-user-submit"
                  disabled={actionLoading || !newEmail.trim()}
                  className="px-4 py-2.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold text-sm rounded-xl transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0 shadow-sm"
                >
                  {actionLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      {isVi ? 'Thêm người dùng' : 'Add User'}
                    </>
                  )}
                </button>
              </form>

              {/* User Search / Picker Popover Dropdown */}
              {showPicker && (
                <div 
                  id="user-picker-dropdown"
                  className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-20 max-h-52 overflow-y-auto divide-y divide-gray-100"
                >
                  <div className="p-2 bg-slate-50 flex items-center justify-between border-b border-gray-100 text-[11px] text-gray-500 font-semibold">
                    <span>{isVi ? 'Chọn người dùng để cấp quyền:' : 'Select user to grant access:'}</span>
                    {searchLoading && <Loader2 className="w-3 h-3 animate-spin text-indigo-600" />}
                  </div>

                  {searchResults.length === 0 ? (
                    <div className="p-4 text-center text-xs text-gray-400">
                      {searchQuery ? (isVi ? 'Không tìm thấy người dùng phù hợp.' : 'No matching users found.') : (isVi ? 'Bắt đầu nhập để tìm kiếm người dùng.' : 'Start typing to find users.')}
                    </div>
                  ) : (
                    searchResults.map((user) => {
                      const isAlreadyAdded = allowedUsers.some(
                        (u) => u._id === user._id || u.email.toLowerCase() === user.email.toLowerCase()
                      );

                      return (
                        <div
                          key={user._id}
                          onClick={() => {
                            if (!isAlreadyAdded) {
                              handleAddEmail(user.email);
                            }
                          }}
                          className={`p-2.5 flex items-center justify-between transition-colors ${
                            isAlreadyAdded
                              ? 'bg-emerald-50/50 cursor-default'
                              : 'hover:bg-indigo-50/70 cursor-pointer'
                          }`}
                        >
                          <div className="flex flex-col text-left">
                            <span className="text-xs font-semibold text-gray-900">{user.email}</span>
                            <span className="text-[10px] text-gray-400">
                              {user.displayName ? `${user.displayName} • ` : ''}{isVi ? 'Vai trò' : 'Role'}: {user.role}
                            </span>
                          </div>

                          {isAlreadyAdded ? (
                            <span className="text-[11px] font-semibold text-emerald-600 inline-flex items-center gap-1 bg-emerald-100/70 px-2 py-0.5 rounded-full">
                              <Check className="w-3 h-3" /> {isVi ? 'Đã thêm' : 'Added'}
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddEmail(user.email);
                              }}
                              className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-600 hover:text-white text-[#4F46E5] text-xs font-bold rounded-lg transition-colors inline-flex items-center gap-1 shadow-2xs"
                            >
                              <UserPlus className="w-3 h-3" /> {isVi ? 'Chọn & Thêm' : 'Pick & Add'}
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Allowed Users List */}
            <div className="flex-1 min-h-0 flex flex-col mb-2">
              <div className="flex items-center justify-between mb-2 shrink-0">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  {isVi ? 'Tài khoản được cấp quyền' : 'Allowed Accounts'} ({allowedUsers.length})
                </span>
                {allowedUsers.length === 0 && (
                  <span className="text-[11px] font-semibold text-gray-500">
                    {isVi ? 'Chưa giới hạn theo tài khoản' : 'No individual restrictions'}
                  </span>
                )}
              </div>

              <div className="border border-gray-200 rounded-xl overflow-y-auto flex-1 divide-y divide-gray-100 bg-white min-h-[140px]">
                {allowedLoading ? (
                  <div className="p-6 text-center text-gray-400 text-sm flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#4F46E5]" />
                    {isVi ? 'Đang tải danh sách người dùng...' : 'Loading allowed users...'}
                  </div>
                ) : allowedUsers.length === 0 ? (
                  <div className="p-6 text-center text-gray-400 text-xs leading-relaxed">
                    {isVi ? 'Chưa có giới hạn theo tài khoản cá nhân nào.' : 'No individual user accounts restricted.'}
                  </div>
                ) : (
                  allowedUsers.map((user) => (
                    <div key={user._id} className="p-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-gray-900">{user.email}</span>
                        <span className="text-[11px] text-gray-400 font-mono">
                          ID: {user._id} ({user.role})
                        </span>
                      </div>
                      <button
                        onClick={() => handleRemoveUser(user._id, user.email)}
                        disabled={actionLoading}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                        title={isVi ? 'Xóa quyền truy cập người dùng' : 'Remove user access'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: GROUPS & COHORTS */}
        {activeTab === 'groups' && (
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Assign Group Section */}
            <div className="mb-3 relative shrink-0" ref={groupContainerRef}>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-600">
                  {isVi ? 'Chọn Nhóm / Lớp học để cấp quyền' : 'Select Group / Cohort to Link'}
                </label>
                <button
                  type="button"
                  id="toggle-group-picker-btn"
                  onClick={() => {
                    setShowGroupPicker((prev) => !prev);
                    if (!showGroupPicker) setGroupSearchQuery('');
                  }}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
                >
                  <Users className="w-3.5 h-3.5" />
                  {isVi ? (showGroupPicker ? 'Ẩn danh sách nhóm' : 'Duyệt nhóm / lớp') : (showGroupPicker ? 'Hide Cohort List' : 'Browse Classes / Cohorts')}
                </button>
              </div>

              <div className="relative flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    id="input-search-group"
                    placeholder={isVi ? 'Tìm kiếm theo tên lớp, khối hoặc trường...' : 'Search by class name, grade, or school...'}
                    value={groupSearchQuery}
                    onFocus={() => setShowGroupPicker(true)}
                    onChange={(e) => {
                      setGroupSearchQuery(e.target.value);
                      setShowGroupPicker(true);
                    }}
                    disabled={actionLoading}
                    className="w-full pl-9 pr-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none disabled:bg-gray-50"
                  />
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                </div>

                <button
                  type="button"
                  id="btn-browse-groups"
                  onClick={() => setShowGroupPicker((prev) => !prev)}
                  className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors inline-flex items-center gap-1 shrink-0"
                >
                  <span>{isVi ? 'Chọn nhóm' : 'Pick Group'}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                </button>
              </div>

              {/* Group Search / Picker Popover Dropdown */}
              {showGroupPicker && (
                <div 
                  id="group-picker-dropdown"
                  className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-20 max-h-56 overflow-y-auto divide-y divide-gray-100"
                >
                  <div className="p-2 bg-slate-50 flex items-center justify-between border-b border-gray-100 text-[11px] text-gray-500 font-semibold">
                    <span>{isVi ? 'Danh sách Nhóm & Lớp có sẵn:' : 'Available Classes / Cohorts:'}</span>
                    {groupsLoading && <Loader2 className="w-3 h-3 animate-spin text-indigo-600" />}
                  </div>

                  {filteredAvailableGroups.length === 0 ? (
                    <div className="p-4 text-center text-xs text-gray-400">
                      {groupsLoading ? (isVi ? 'Đang tải danh sách nhóm...' : 'Loading groups...') : (isVi ? 'Không tìm thấy nhóm phù hợp.' : 'No matching groups found.')}
                    </div>
                  ) : (
                    filteredAvailableGroups.map((grp) => {
                      const grpId = grp.id || grp._id || '';
                      const isAssigned = assignedGroupIds.has(grpId);
                      const studentCount = typeof grp.studentCount === 'number'
                        ? grp.studentCount
                        : (Array.isArray(grp.studentEmails) ? grp.studentEmails.length : 0);

                      return (
                        <div
                          key={grpId}
                          onClick={() => {
                            if (!isAssigned) {
                              handleAddGroup(grpId, grp.name);
                            }
                          }}
                          className={`p-3 flex items-center justify-between transition-colors ${
                            isAssigned
                              ? 'bg-emerald-50/50 cursor-default'
                              : 'hover:bg-indigo-50/70 cursor-pointer'
                          }`}
                        >
                          <div className="flex flex-col text-left space-y-0.5">
                            <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-primary" />
                              {grp.name}
                            </span>
                            {(grp.schoolName || grp.gradeLevel) && (
                              <span className="text-[10px] text-gray-500">
                                {[grp.schoolName, grp.gradeLevel].filter(Boolean).join(' • ')}
                              </span>
                            )}
                            <span className="text-[10px] text-gray-400">
                              {studentCount} {isVi ? 'học sinh đã ghi danh' : 'enrolled student(s)'}
                            </span>
                          </div>

                          {isAssigned ? (
                            <span className="text-[11px] font-semibold text-emerald-600 inline-flex items-center gap-1 bg-emerald-100/70 px-2 py-0.5 rounded-full">
                              <Check className="w-3 h-3" /> {isVi ? 'Đã gán' : 'Assigned'}
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddGroup(grpId, grp.name);
                              }}
                              className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-600 hover:text-white text-[#4F46E5] text-xs font-bold rounded-lg transition-colors inline-flex items-center gap-1 shadow-2xs"
                            >
                              <PlusCircle className="w-3 h-3" /> {isVi ? 'Gán nhóm' : 'Assign Group'}
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Assigned Groups List */}
            <div className="flex-1 min-h-0 flex flex-col mb-2">
              <div className="flex items-center justify-between mb-2 shrink-0">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  {isVi ? 'Nhóm & Lớp đã được cấp quyền' : 'Assigned Cohorts & Classes'} ({allowedGroups.length})
                </span>
                {allowedGroups.length === 0 && (
                  <span className="text-[11px] font-semibold text-gray-500">
                    {isVi ? 'Chưa giới hạn theo nhóm' : 'No group restrictions'}
                  </span>
                )}
              </div>

              <div className="border border-gray-200 rounded-xl overflow-y-auto flex-1 divide-y divide-gray-100 bg-white min-h-[140px]">
                {allowedLoading ? (
                  <div className="p-6 text-center text-gray-400 text-sm flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#4F46E5]" />
                    {isVi ? 'Đang tải nhóm đã gán...' : 'Loading assigned groups...'}
                  </div>
                ) : allowedGroups.length === 0 ? (
                  <div className="p-6 text-center text-gray-400 text-xs leading-relaxed space-y-1">
                    <p>{isVi ? 'Chưa có nhóm nào được cấp quyền cho bài thi này.' : 'No groups currently assigned to this test.'}</p>
                    <p className="text-[11px] text-gray-500">
                      {isVi 
                        ? 'Gán một nhóm sẽ tự động cấp quyền truy cập cho tất cả học sinh hiện tại và sau này của nhóm đó.' 
                        : 'Assigning a group automatically allows all current and future members of that cohort to access the test.'}
                    </p>
                  </div>
                ) : (
                  allowedGroups.map((group) => {
                    const grpId = group.id || group._id || '';
                    const isExpanded = expandedGroupIds.has(grpId);
                    const studentCount = typeof group.studentCount === 'number'
                      ? group.studentCount
                      : (Array.isArray(group.studentEmails) ? group.studentEmails.length : 0);

                    return (
                      <div key={grpId} className="p-3 hover:bg-gray-50/80 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-gray-900">{group.name}</span>
                              <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-100 text-[#4F46E5] text-[10px] font-bold">
                                {studentCount} {isVi ? 'học sinh' : 'Students'}
                              </span>
                            </div>

                            {(group.schoolName || group.gradeLevel) && (
                              <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                                {group.schoolName && (
                                  <span className="inline-flex items-center gap-1">
                                    <School className="w-3 h-3 text-slate-400" />
                                    {group.schoolName}
                                  </span>
                                )}
                                {group.gradeLevel && (
                                  <span className="inline-flex items-center gap-1">
                                    <GraduationCap className="w-3 h-3 text-slate-400" />
                                    {group.gradeLevel}
                                  </span>
                                )}
                              </p>
                            )}

                            {Array.isArray(group.studentEmails) && group.studentEmails.length > 0 && (
                              <button
                                type="button"
                                onClick={() => toggleExpandGroup(grpId)}
                                className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1 mt-0.5"
                              >
                                {isExpanded ? (
                                  <>
                                    <ChevronUp className="w-3 h-3" /> {isVi ? 'Ẩn danh sách học sinh' : 'Hide enrolled students'}
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="w-3 h-3" /> {isVi ? `Xem ${group.studentEmails.length} học sinh trong nhóm` : `View ${group.studentEmails.length} enrolled student(s)`}
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                          <button
                            onClick={() => handleRemoveGroup(grpId, group.name)}
                            disabled={actionLoading}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                            title={isVi ? 'Xóa quyền nhóm này' : 'Remove group access'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Expanded Student Emails Preview */}
                        {isExpanded && Array.isArray(group.studentEmails) && (
                          <div className="mt-2.5 pt-2 border-t border-gray-100 pl-2">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                              {isVi ? 'Email học sinh trong nhóm:' : 'Enrolled Student Emails:'}
                            </p>
                            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                              {group.studentEmails.map((email, idx) => (
                                <span
                                  key={idx}
                                  className="text-[11px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200"
                                >
                                  {email}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between shrink-0 pt-2 border-t border-gray-100 mt-2">
          <div className="text-xs text-gray-500 font-medium">
            {totalRestrictions === 0 ? (
              <span className="text-emerald-600 font-semibold">
                ● {isVi ? 'Mở cho tất cả học sinh đăng nhập' : 'Accessible to all signed-in users'}
              </span>
            ) : (
              <span className="text-indigo-600 font-semibold">
                ● {isVi ? 'Đang áp dụng giới hạn quyền truy cập' : 'Access strictly restricted'}
              </span>
            )}
          </div>

          <button
            onClick={onClose}
            id="close-access-modal-footer-btn"
            className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm rounded-xl transition-colors"
          >
            {isVi ? 'Đóng' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
