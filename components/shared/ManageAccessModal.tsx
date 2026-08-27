'use client';

import { useState, useEffect } from 'react';
import { Shield, UserPlus, Trash2, X, Loader2 } from 'lucide-react';

interface AllowedUser {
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

  const endpoint = apiEndpoint || `/api/educator/tests/${test._id || test.id}/access`;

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

  if (!isOpen || !test) return null;

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;

    setActionLoading(true);
    setAccessError(null);
    setAccessSuccess(null);

    try {
      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add', email: newEmail.trim() })
      });

      const data = await res.json();
      if (res.ok) {
        setAllowedUsers(data.allowedUsers || []);
        setNewEmail('');
        setAccessSuccess(`Added access for ${newEmail.trim()}`);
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
      <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-150">
        <div className="flex items-start justify-between gap-4 mb-4">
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

        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 mb-5 text-xs text-slate-600 leading-relaxed">
          <span className="font-bold text-slate-800">Rule:</span> When the allowed users list is empty, this test is <span className="font-semibold text-emerald-700">Public</span> to any logged-in user. Adding users restricts access exclusively to those specified accounts.
        </div>

        {accessError && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl flex items-center justify-between">
            <span>{accessError}</span>
            <button onClick={() => setAccessError(null)} className="text-red-400 hover:text-red-600">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {accessSuccess && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold rounded-xl flex items-center justify-between">
            <span>{accessSuccess}</span>
            <button onClick={() => setAccessSuccess(null)} className="text-emerald-400 hover:text-emerald-600">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Add User Input Form */}
        <form onSubmit={handleAddUser} className="flex gap-2 mb-5">
          <input
            type="email"
            placeholder="Enter user email (e.g., student@example.com)..."
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            disabled={actionLoading}
            className="flex-1 px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5] outline-none disabled:bg-gray-50"
          />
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

        {/* Allowed Users List */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Allowed Accounts ({allowedUsers.length})
            </span>
            {allowedUsers.length === 0 && (
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                Currently Public
              </span>
            )}
          </div>

          <div className="border border-gray-200 rounded-xl max-h-56 overflow-y-auto divide-y divide-gray-100 bg-white">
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

        <div className="flex justify-end">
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
