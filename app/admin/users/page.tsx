'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { UserItem } from '@/components/admin/users/types';
import { UserMetricBar } from '@/components/admin/users/UserMetricBar';
import { UserTable } from '@/components/admin/users/UserTable';
import { DeleteUserModal } from '@/components/admin/users/DeleteUserModal';
import { SelfDemoteModal } from '@/components/admin/users/SelfDemoteModal';
import { CreateUserModal } from '@/components/admin/users/CreateUserModal';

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

  // Modal State for Creation
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Modal State for Deletion
  const [userToDelete, setUserToDelete] = useState<{ id: string; email: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Modal State for Self-Demote Warning
  const [selfDemoteTarget, setSelfDemoteTarget] = useState<{ userId: string; newRole: string } | null>(null);

  // Status feedback toast banner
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

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isCreateModalOpen) {
          setIsCreateModalOpen(false);
        }
        if (userToDelete && !isDeleting) {
          setUserToDelete(null);
        }
        if (selfDemoteTarget) {
          setSelfDemoteTarget(null);
          refetch();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCreateModalOpen, userToDelete, isDeleting, selfDemoteTarget]);

  // Handle user created callback
  const handleUserCreated = (newUser: UserItem, message: string) => {
    setFeedback({
      type: 'success',
      message
    });
    refetch();
  };

  // Auto-dismiss toast feedback after 5 seconds
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const handleRoleSelect = (userId: string, newRole: string) => {
    if (userId === currentUserId && newRole !== 'admin') {
      setSelfDemoteTarget({ userId, newRole });
      return;
    }
    executeRoleChange(userId, newRole);
  };

  const executeRoleChange = async (userId: string, newRole: string) => {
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
      setSelfDemoteTarget(null);
    }
  };

  const confirmDeleteClick = (userId: string, email: string) => {
    if (userId === currentUserId) {
      setFeedback({ type: 'error', message: 'You cannot delete your own admin account.' });
      return;
    }
    setUserToDelete({ id: userId, email });
  };

  const executeDeleteUser = async () => {
    if (!userToDelete) return;

    setIsDeleting(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/users/${userToDelete.id}`, {
        method: 'DELETE'
      });

      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: `User ${userToDelete.email} has been permanently deleted.` });
        setUserToDelete(null);
        refetch();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Failed to delete user account.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error deleting user.' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview Metric Bar */}
      <UserMetricBar
        totalCount={totalCount}
        selectedRole={selectedRole}
        onSelectRole={(role) => {
          setSelectedRole(role);
          setPage(1);
        }}
      />

      {/* Feedback Toast Notification */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-sm font-semibold flex items-center justify-between border shadow-xs transition-all duration-200 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-black/5 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Table Card */}
      <UserTable
        users={users}
        totalCount={totalCount}
        loading={loading}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        selectedRole={selectedRole}
        onRoleFilterChange={(role) => {
          setSelectedRole(role);
          setPage(1);
        }}
        currentUserId={currentUserId}
        actionLoading={actionLoading}
        onRoleSelect={handleRoleSelect}
        onDeleteClick={confirmDeleteClick}
        onCreateUserClick={() => setIsCreateModalOpen(true)}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />

      {/* Create User Modal */}
      <CreateUserModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onUserCreated={handleUserCreated}
      />

      {/* Delete User Modal */}
      <DeleteUserModal
        userToDelete={userToDelete}
        isDeleting={isDeleting}
        onClose={() => setUserToDelete(null)}
        onConfirm={executeDeleteUser}
      />

      {/* Self-Demotion Warning Modal */}
      <SelfDemoteModal
        selfDemoteTarget={selfDemoteTarget}
        actionLoading={!!actionLoading}
        onCancel={() => {
          setSelfDemoteTarget(null);
          refetch();
        }}
        onConfirm={() => {
          if (selfDemoteTarget) {
            executeRoleChange(selfDemoteTarget.userId, selfDemoteTarget.newRole);
          }
        }}
      />
    </div>
  );
}
