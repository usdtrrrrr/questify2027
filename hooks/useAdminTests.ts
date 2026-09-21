import { useState, useEffect, useCallback, useMemo } from 'react';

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

export function useAdminTests() {
  const [tests, setTests] = useState<AdminTestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Delete Modal state
  const [testToDelete, setTestToDelete] = useState<{ id: string; title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Toast feedback state
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Manage Access Modal state
  const [accessModalTest, setAccessModalTest] = useState<{
    id: string;
    _id: string;
    title: string;
    allowedUsers?: string[];
    allowedGroupIds?: string[];
    allowedGroups?: string[];
  } | null>(null);

  const fetchTests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/tests');
      const data = await res.json();
      if (res.ok && data.tests) {
        setTests(data.tests);
      }
    } catch (err) {
      console.error('Failed to fetch admin tests:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    fetch('/api/admin/tests')
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (data.tests) setTests(data.tests);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error('Failed to fetch admin tests:', err);
          setLoading(false);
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

      // Optimistic update
      setTests((prev) => prev.map((t) => (t._id === id ? { ...t, is_published: newStatus } : t)));

      try {
        const res = await fetch(`/api/admin/tests/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ is_published: newStatus })
        });

        if (!res.ok) {
          alert('Failed to update status');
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
    async (testId: string, mode: 'train' | 'test', currentModes: string[] = ['test']) => {
      const isChecked = currentModes.includes(mode);
      let newModes: string[];
      if (isChecked) {
        newModes = currentModes.filter((m) => m !== mode);
        if (newModes.length === 0) {
          alert('At least one mode (Train Mode or Test Mode) must be selected.');
          return;
        }
      } else {
        newModes = [...currentModes, mode];
      }

      // Optimistic update
      setTests((prev) =>
        prev.map((t) => (t._id === testId || t.id === testId ? { ...t, allowedModes: newModes } : t))
      );

      try {
        const res = await fetch(`/api/admin/tests/${testId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ allowedModes: newModes })
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          alert(errData.error || 'Failed to update allowed modes');
          fetchTests();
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
        setTests((prev) => prev.filter((t) => t._id !== testToDelete.id && t.id !== testToDelete.id));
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

  const openAccessModal = useCallback((test: any) => {
    setAccessModalTest({
      id: test.id,
      _id: test._id,
      title: test.title || test.id,
      allowedUsers: test.allowedUsers,
      allowedGroupIds: test.allowedGroupIds || test.allowedGroups,
      allowedGroups: test.allowedGroups || test.allowedGroupIds
    });
  }, []);

  const handleAllowedUsersUpdated = useCallback(
    (allowedUserIds: string[]) => {
      if (!accessModalTest) return;
      setTests((prev) =>
        prev.map((t) => (t._id === accessModalTest._id ? { ...t, allowedUsers: allowedUserIds } : t))
      );
    },
    [accessModalTest]
  );

  const handleAllowedGroupsUpdated = useCallback(
    (allowedGroupIds: string[]) => {
      if (!accessModalTest) return;
      setTests((prev) =>
        prev.map((t) =>
          t._id === accessModalTest._id || t.id === accessModalTest.id
            ? { ...t, allowedGroupIds, allowedGroups: allowedGroupIds }
            : t
        )
      );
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
    handleAllowedUsersUpdated,
    handleAllowedGroupsUpdated
  };
}
