'use client';

import { useState, useEffect, useRef } from 'react';
import { Shield, UserPlus, Trash2, X, Loader2, Search, Check, Users } from 'lucide-react';

interface AllowedUser {
  _id: string;
  email: string;
  role: string;
}

interface CandidateUser {
  _id: string;
  email: string;
  role: string;
}

interface ManageAccessModalProps {
  test: { id: string; _id: string; title: string };
  isOpen: boolean;
  onClose: () => void;
  onAllowedUsersUpdated?: (allowedUserIds: string[]) => void;
  apiEndpoint?: string; // e.g. /api/educator/tests/[id]/access or /api/admin/tests/[id]/access
}

export function ManageAccessModal({
  test,
  isOpen,
  onClose,
  onAllowedUsersUpdated,
  apiEndpoint
}: ManageAccessModalProps) {
  const [allowedUsers, setAllowedUsers] = useState<AllowedUser[]>([]);
  const [allowedLoading, setAllowedLoading] = useState(false);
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

  const endpoint = apiEndpoint || `/api/educator/tests/${test._id || test.id}/access`;
  const usersApiEndpoint = endpoint.includes('/admin/') ? '/api/admin/users' : '/api/educator/users';

  // Fetch allowed users on modal open
  useEffect(() => {
    if (!isOpen || !test) return;

    let ignore = false;

    fetch(endpoint)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (data.allowedUsers) {
            setAllowedUsers(data.allowedUsers);
          } else if (data.error) {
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

  // Handle click outside to dismiss picker popover
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowPicker(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isOpen || !test) return null;

  const isUserAllowed = (candidate: CandidateUser) => {
    return allowedUsers.some(
      (u) => u._id === candidate._id || u.email.toLowerCase() === candidate.email.toLowerCase()
    );
  };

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-150 relative max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-3 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <Shield className="w-4 h-4" />
              </div>
              <h3 className="text-xl font-bold text-[#1E1B4B]">Manage Access</h3>
            </div>
            <p className="text-xs text-gray-500 mt-1 font-mono">{test.title} ({test.id})</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Rule Banner */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 mb-4 text-xs text-slate-600 leading-relaxed shrink-0">
          <span className="font-bold text-slate-800">Rule:</span> When the list is empty, this test is <span className="font-semibold text-emerald-700">Public</span> to all signed-in users. Adding users restricts access exclusively to those selected accounts.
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

        {/* Add / Pick User Section */}
        <div className="mb-4 relative shrink-0" ref={searchContainerRef}>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-600">
              Add User by Email or Pick from Search
            </label>
            <button
              type="button"
              onClick={() => {
                setShowPicker((prev) => !prev);
                if (!showPicker) setSearchQuery('');
              }}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
            >
              <Users className="w-3.5 h-3.5" />
              {showPicker ? 'Hide User Picker' : 'Browse / Pick Users'}
            </button>
          </div>

          <form onSubmit={handleFormSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="email"
                placeholder="Type email or search user name/email..."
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
              disabled={actionLoading || !newEmail.trim()}
              className="px-4 py-2.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold text-sm rounded-xl transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0 shadow-sm"
            >
              {actionLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Add User
                </>
              )}
            </button>
          </form>

          {/* User Search / Picker Popover Dropdown */}
          {showPicker && (
            <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-20 max-h-52 overflow-y-auto divide-y divide-gray-100">
              <div className="p-2 bg-slate-50 flex items-center justify-between border-b border-gray-100 text-[11px] text-gray-500 font-semibold">
                <span>Select user to grant access:</span>
                {searchLoading && (
                  <span className="flex items-center gap-1 text-indigo-600">
                    <Loader2 className="w-3 h-3 animate-spin" /> Searching...
                  </span>
                )}
              </div>

              {searchResults.length === 0 ? (
                <div className="p-4 text-center text-xs text-gray-400">
                  {searchLoading ? 'Loading users...' : 'No users found matching query.'}
                </div>
              ) : (
                searchResults.map((user) => {
                  const alreadyAllowed = isUserAllowed(user);
                  return (
                    <div
                      key={user._id}
                      className={`p-2.5 flex items-center justify-between transition-colors ${
                        alreadyAllowed ? 'bg-indigo-50/40 opacity-80' : 'hover:bg-gray-50 cursor-pointer'
                      }`}
                      onClick={() => {
                        if (!alreadyAllowed && !actionLoading) {
                          setNewEmail(user.email);
                        }
                      }}
                    >
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-gray-900">{user.email}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 font-medium">
                            {user.role}
                          </span>
                        </div>
                        <span className="text-[10px] text-gray-400 font-mono">ID: {user._id}</span>
                      </div>

                      {alreadyAllowed ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">
                          <Check className="w-3 h-3" /> Added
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
                          <UserPlus className="w-3 h-3" /> Pick & Add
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
        <div className="flex-1 min-h-0 flex flex-col mb-4">
          <div className="flex items-center justify-between mb-2 shrink-0">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Allowed Accounts ({allowedUsers.length})
            </span>
            {allowedUsers.length === 0 && (
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                Currently Public
              </span>
            )}
          </div>

          <div className="border border-gray-200 rounded-xl overflow-y-auto flex-1 divide-y divide-gray-100 bg-white">
            {allowedLoading ? (
              <div className="p-6 text-center text-gray-400 text-sm flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#4F46E5]" />
                Loading allowed users...
              </div>
            ) : allowedUsers.length === 0 ? (
              <div className="p-6 text-center text-gray-400 text-xs leading-relaxed">
                No individual user restrictions. Anyone signed in can take this test.
              </div>
            ) : (
              allowedUsers.map((user) => (
                <div key={user._id} className="p-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-gray-900">{user.email}</span>
                    <span className="text-[11px] text-gray-400 font-mono">ID: {user._id} ({user.role})</span>
                  </div>
                  <button
                    onClick={() => handleRemoveUser(user._id, user.email)}
                    disabled={actionLoading}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                    title="Remove user access"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end shrink-0 pt-2">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm rounded-xl transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
