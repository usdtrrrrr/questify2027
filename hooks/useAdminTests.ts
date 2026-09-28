import { useState, useEffect, useCallback, useMemo } from 'react';
import { adminClientCache } from '@/lib/cache/adminClientCache';

export interface AdminTestItem {
  _id: string;
  id?: string;
  title?: string;
  difficulty?: string;
  questionCount?: number;
  allowedModes?: string[];
  allowedUsers?: string[];
  accessCode?: string;
  accessCodes?: Array<{ code: string; name: string; expiresAt?: any }>;
  accessControl?: 'public' | 'restricted' | string;
  isPublic?: boolean;
  visibility?: 'public' | 'private' | 'code';
  creatorEmail?: string;
  is_published?: boolean;
  [key: string]: any;
}

const CACHE_KEY = 'admin:tests';

export function useAdminTests() {
  const cachedData = adminClientCache.getData<AdminTestItem[]>(CACHE_KEY);
  const [tests, setTests] = useState<AdminTestItem[]>(() => cachedData || []);
  const [loading, setLoading] = useState(!cachedData && !adminClientCache.has(CACHE_KEY));
  const [isRevalidating, setIsRevalidating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Delete Modal state
  const [testToDelete, setTestToDelete] = useState<{ id: string; title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Toast feedback state
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Alert Modal state
  const [alertModal, setAlertModal] = useState<{
    isOpen: boolean;
    title?: string;
    message: string;
    type?: 'error' | 'warning' | 'info' | 'success';
  } | null>(null);

  const closeAlertModal = () => setAlertModal(null);

  // Manage Access Modal state
  const [accessModalInitialTab, setAccessModalInitialTab] = useState<"passcode" | "users" | "groups">("passcode");
  const [accessModalTest, setAccessModalTest] = useState<{
    id: string;
    _id: string;
    title: string;
    allowedUsers?: string[];
    allowedGroupIds?: string[];
    allowedGroups?: string[];
    accessCode?: string;
  } | null>(null);

  const fetchTests = useCallback(async (forceLoading = false) => {
    if (forceLoading) setLoading(true);
    else setIsRevalidating(true);
    try {
      const res = await fetch('/api/admin/tests');
      const data = await res.json();
      if (res.ok && data.tests) {
        adminClientCache.set(CACHE_KEY, data.tests);
        setTests(data.tests);
      }
    } catch (err) {
      console.error('Failed to fetch admin tests:', err);
    } finally {
      setLoading(false);
      setIsRevalidating(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore) {
        setIsRevalidating(true);
      }
    });

    fetch('/api/admin/tests')
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (data.tests) {
            adminClientCache.set(CACHE_KEY, data.tests);
            setTests(data.tests);
          }
          setLoading(false);
          setIsRevalidating(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error('Failed to fetch admin tests:', err);
          setLoading(false);
          setIsRevalidating(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  // Auto-dismiss toast after 4s
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleTogglePublish = useCallback(
    async (id: string, currentStatus: boolean) => {
      const newStatus = !currentStatus;

      // Optimistic update + cache update
      setTests((prev) => {
        const updated = prev.map((t) => (t._id === id ? { ...t, is_published: newStatus } : t));
        adminClientCache.set(CACHE_KEY, updated);
        return updated;
      });

      try {
        const res = await fetch(`/api/admin/tests/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ is_published: newStatus })
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          setAlertModal({
            isOpen: true,
            title: 'Error',
            message: errData.error || 'Failed to update status',
            type: 'error'
          });
          fetchTests();
        }
      } catch (err) {
        console.error(err);
        fetchTests();
      }
    },
    [fetchTests]
  );

  const handleToggleMode = useCallback(
    async (testId: string, mode: 'train' | 'test' | 'perfect', currentModes: string[] = ['test']) => {
      const isChecked = currentModes.includes(mode);
      let newModes: string[];
      if (isChecked) {
        newModes = currentModes.filter((m) => m !== mode);
        if (newModes.length === 0) {
          setAlertModal({
            isOpen: true,
            title: 'Warning',
            message: 'At least one mode (Train, Test, or Perfect Mode) must be selected.',
            type: 'warning'
          });
          return;
        }
      } else {
        newModes = [...currentModes, mode];
      }

      // Optimistic update + cache update
      setTests((prev) => {
        const updated = prev.map((t) => (t._id === testId || t.id === testId ? { ...t, allowedModes: newModes } : t));
        adminClientCache.set(CACHE_KEY, updated);
        return updated;
      });

      try {
        const res = await fetch(`/api/admin/tests/${testId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ allowedModes: newModes })
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          setAlertModal({
            isOpen: true,
            title: 'Error',
            message: errData.error || 'Failed to update allowed modes',
            type: 'error'
          });
          fetchTests();
        } else {
          adminClientCache.invalidatePrefix('educator:test');
          adminClientCache.invalidatePrefix('educator:tests');
        }
      } catch (err) {
        console.error(err);
        fetchTests();
      }
    },
    [fetchTests]
  );

  const handleDelete = useCallback(async () => {
    if (!testToDelete) return;
    setIsDeleting(true);

    try {
      const res = await fetch(`/api/admin/tests/${testToDelete.id}`, {
        method: 'DELETE'
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setTests((prev) => {
          const updated = prev.filter((t) => t._id !== testToDelete.id && t.id !== testToDelete.id);
          adminClientCache.set(CACHE_KEY, updated);
          return updated;
        });
        setToast({
          type: 'success',
          message: `Test "${testToDelete.title}" deleted successfully.`
        });
        setTestToDelete(null);
      } else {
        setToast({
          type: 'error',
          message: data.error || 'Failed to delete test.'
        });
      }
    } catch (err: any) {
      console.error(err);
      setToast({
        type: 'error',
        message: err.message || 'Network error deleting test.'
      });
    } finally {
      setIsDeleting(false);
    }
  }, [testToDelete]);

  const openAccessModal = useCallback((test: any, initialTab?: "passcode" | "users" | "groups") => {
    setAccessModalInitialTab(initialTab || "passcode");
    setAccessModalTest({
      id: test.id,
      _id: test._id,
      title: test.title || test.id,
      allowedUsers: test.allowedUsers,
      allowedGroupIds: test.allowedGroupIds || test.allowedGroups,
      allowedGroups: test.allowedGroups || test.allowedGroupIds,
      accessCode: test.accessCode || (Array.isArray(test.accessCodes) && test.accessCodes[0]?.code) || ""
    });
  }, []);

  const handlePasscodeUpdated = useCallback((newCode: string) => {
    if (!accessModalTest) return;
    setTests((prev) => {
      const updated = prev.map((t) =>
        t._id === accessModalTest._id || t.id === accessModalTest.id
          ? {
              ...t,
              accessCode: newCode,
              accessCodes: newCode ? [{ code: newCode, name: "Default Access Code" }] : [],
              visibility: (newCode ? "code" : "public") as "public" | "code" | "private",
              isPublic: !newCode
            }
          : t
      );
      adminClientCache.set(CACHE_KEY, updated);
      return updated;
    });
  }, [accessModalTest]);

  const handleAllowedUsersUpdated = useCallback(
    (allowedUserIds: string[]) => {
      if (!accessModalTest) return;
      setTests((prev) => {
        const updated = prev.map((t) => (t._id === accessModalTest._id ? { ...t, allowedUsers: allowedUserIds } : t));
        adminClientCache.set(CACHE_KEY, updated);
        return updated;
      });
    },
    [accessModalTest]
  );

  const handleAllowedGroupsUpdated = useCallback(
    (allowedGroupIds: string[]) => {
      if (!accessModalTest) return;
      setTests((prev) => {
        const updated = prev.map((t) =>
          t._id === accessModalTest._id || t.id === accessModalTest.id
            ? { ...t, allowedGroupIds, allowedGroups: allowedGroupIds }
            : t
        );
        adminClientCache.set(CACHE_KEY, updated);
        return updated;
      });
    },
    [accessModalTest]
  );

  const filteredTests = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return tests;
    return tests.filter(
      (t) =>
        t.title?.toLowerCase().includes(term) ||
        t.creatorEmail?.toLowerCase().includes(term) ||
        t.id?.toLowerCase().includes(term)
    );
  }, [tests, searchTerm]);

  return {
    tests,
    setTests,
    loading,
    isRevalidating,
    searchTerm,
    setSearchTerm,
    filteredTests,
    testToDelete,
    setTestToDelete,
    isDeleting,
    toast,
    setToast,
    accessModalTest,
    setAccessModalTest,
    fetchTests,
    handleTogglePublish,
    handleToggleMode,
    handleDelete,
    openAccessModal,
    accessModalInitialTab,
    handlePasscodeUpdated,
    handleAllowedUsersUpdated,
    handleAllowedGroupsUpdated,
    alertModal,
    setAlertModal,
    closeAlertModal
  };
}
