import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { UserItem } from '@/components/admin/users/types';
import { adminClientCache } from '@/lib/cache/adminClientCache';

export interface AdminUsersFeedback {
  type: 'success' | 'error';
  message: string;
}

interface CachedUsersData {
  users: UserItem[];
  pages: number;
  total: number;
}

const DEFAULT_USERS_CACHE_KEY = 'admin:users:search=&role=all&status=all&page=1';

export function useAdminUsers() {
  const router = useRouter();
  const { data: session } = useSession();
  const currentUserId = (session?.user as any)?.id;

  const cachedInitial = adminClientCache.getData<CachedUsersData>(DEFAULT_USERS_CACHE_KEY);

  const [users, setUsers] = useState<UserItem[]>(() => cachedInitial?.users || []);
  const [totalCount, setTotalCount] = useState<number>(() => cachedInitial?.total || 0);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState<number>(() => cachedInitial?.pages || 1);
  const [loading, setLoading] = useState<boolean>(() => !cachedInitial);
  const [isRevalidating, setIsRevalidating] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Modal State for Creation
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Modal State for Editing User
  const [userToEdit, setUserToEdit] = useState<UserItem | null>(null);

  // Modal State for Deletion
  const [userToDelete, setUserToDelete] = useState<{ id: string; email: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Modal State for Self-Demote Warning
  const [selfDemoteTarget, setSelfDemoteTarget] = useState<{ userId: string; newRole: string } | null>(null);

  // Status feedback toast banner
  const [feedback, setFeedback] = useState<AdminUsersFeedback | null>(null);

  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const refetch = useCallback(() => setRefreshTrigger((c) => c + 1), []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1); // Reset to page 1 on new search
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch users on query/role/status/page or refresh change
  useEffect(() => {
    let ignore = false;
    const roleParam = selectedRole !== 'all' ? `&role=${encodeURIComponent(selectedRole)}` : '';
    const statusParam = selectedStatus !== 'all' ? `&status=${encodeURIComponent(selectedStatus)}` : '';

    const cacheKey = `admin:users:search=${encodeURIComponent(debouncedSearch)}&role=${encodeURIComponent(selectedRole)}&status=${encodeURIComponent(selectedStatus)}&page=${page}`;
    const cachedEntry = adminClientCache.getData<CachedUsersData>(cacheKey);

    Promise.resolve().then(() => {
      if (!ignore) {
        if (cachedEntry) {
          setUsers(cachedEntry.users);
          setTotalPages(cachedEntry.pages);
          setTotalCount(cachedEntry.total);
          setLoading(false);
          setIsRevalidating(true);
        } else {
          setLoading(true);
        }
      }
    });

    fetch(
      `/api/admin/users?search=${encodeURIComponent(debouncedSearch)}${roleParam}${statusParam}&page=${page}&limit=10`
    )
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (data.users) {
            adminClientCache.set(cacheKey, {
              users: data.users,
              pages: data.pages || 1,
              total: data.total || 0
            });
            setUsers(data.users);
            setTotalPages(data.pages || 1);
            setTotalCount(data.total || 0);
          } else {
            setFeedback({ type: 'error', message: data.error || 'Failed to load users' });
          }
          setLoading(false);
          setIsRevalidating(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setFeedback({ type: 'error', message: err.message || 'Error fetching users' });
          setLoading(false);
          setIsRevalidating(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [debouncedSearch, selectedRole, selectedStatus, page, refreshTrigger]);

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isCreateModalOpen) {
          setIsCreateModalOpen(false);
        }
        if (userToEdit) {
          setUserToEdit(null);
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
  }, [isCreateModalOpen, userToEdit, userToDelete, isDeleting, selfDemoteTarget, refetch]);

  // Auto-dismiss toast feedback after 5 seconds
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  // Handle user created callback
  const handleUserCreated = useCallback((_newUser: UserItem, message: string) => {
    adminClientCache.invalidatePrefix('admin:users');
    setFeedback({
      type: 'success',
      message
    });
    refetch();
  }, [refetch]);

  // Handle user edited callback
  const handleUserUpdated = useCallback((updatedUser: UserItem, message: string) => {
    adminClientCache.invalidatePrefix('admin:users');
    setUsers((prev) =>
      prev.map((u) => (u._id === updatedUser._id ? { ...u, ...updatedUser } : u))
    );
    setFeedback({
      type: 'success',
      message
    });
    setUserToEdit(null);
    refetch();
  }, [refetch]);

  const executeRoleChange = useCallback(async (userId: string, newRole: string) => {
    setActionLoading(userId);
    setFeedback(null);
    adminClientCache.invalidatePrefix('admin:users');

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
  }, [currentUserId, refetch, router]);

  const handleRoleSelect = useCallback((userId: string, newRole: string) => {
    if (userId === currentUserId && newRole !== 'admin') {
      setSelfDemoteTarget({ userId, newRole });
      return;
    }
    executeRoleChange(userId, newRole);
  }, [currentUserId, executeRoleChange]);

  const handleStatusSelect = useCallback(async (userId: string, newStatus: string) => {
    if (userId === currentUserId && newStatus !== 'active') {
      setFeedback({ type: 'error', message: 'You cannot suspend or deactivate your own admin account.' });
      return;
    }

    setActionLoading(userId);
    setFeedback(null);
    adminClientCache.invalidatePrefix('admin:users');

    // Optimistically update UI
    setUsers((prev) =>
      prev.map((u) => (u._id === userId ? { ...u, status: newStatus as any } : u))
    );

    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error || 'Failed to update user status' });
        refetch();
      } else {
        setFeedback({
          type: 'success',
          message: `Account status updated to ${newStatus.toUpperCase()}`
        });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error updating user status' });
      refetch();
    } finally {
      setActionLoading(null);
    }
  }, [currentUserId, refetch]);

  const confirmDeleteClick = useCallback((userId: string, email: string) => {
    if (userId === currentUserId) {
      setFeedback({ type: 'error', message: 'You cannot delete your own admin account.' });
      return;
    }
    setUserToDelete({ id: userId, email });
  }, [currentUserId]);

  const executeDeleteUser = useCallback(async () => {
    if (!userToDelete) return;

    setIsDeleting(true);
    setFeedback(null);
    adminClientCache.invalidatePrefix('admin:users');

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
  }, [refetch, userToDelete]);

  return {
    users,
    totalCount,
    searchTerm,
    setSearchTerm,
    debouncedSearch,
    selectedRole,
    setSelectedRole,
    selectedStatus,
    setSelectedStatus,
    page,
    setPage,
    totalPages,
    loading,
    isRevalidating,
    actionLoading,
    isCreateModalOpen,
    setIsCreateModalOpen,
    userToEdit,
    setUserToEdit,
    userToDelete,
    setUserToDelete,
    isDeleting,
    selfDemoteTarget,
    setSelfDemoteTarget,
    feedback,
    setFeedback,
    refetch,
    handleUserCreated,
    handleUserUpdated,
    handleRoleSelect,
    executeRoleChange,
    handleStatusSelect,
    confirmDeleteClick,
    executeDeleteUser,
    currentUserId
  };
}
