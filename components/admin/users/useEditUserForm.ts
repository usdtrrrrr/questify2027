import { useState, useEffect } from 'react';
import { UserItem, UserStatus } from './types';
import type { GroupOption } from './CohortFieldsSection';

interface UseEditUserFormOptions {
  user: UserItem;
  onUserUpdated: (user: UserItem, message: string) => void;
  onClose: () => void;
}

export function useEditUserForm({ user, onUserUpdated, onClose }: UseEditUserFormOptions) {
  // Groups state for cohort assignment
  const [groups, setGroups] = useState<GroupOption[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [initialGroupId, setInitialGroupId] = useState<string>('');

  // Form State initialized directly from user
  const [email, setEmail] = useState(user.email || '');
  const [username, setUsername] = useState(user.username || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [role, setRole] = useState<'user' | 'educator' | 'admin'>(user.role || 'user');
  const [status, setStatus] = useState<UserStatus>(user.status || 'active');
  const [displayName, setDisplayName] = useState(user.displayName || '');
  const [bio, setBio] = useState(user.bio || '');

  // Auto-linked School & Grade
  const [schoolName, setSchoolName] = useState(user.schoolName || '');
  const [gradeLevel, setGradeLevel] = useState(user.gradeLevel || '');

  // Subject specialty for educators
  const [subjectSpecialty, setSubjectSpecialty] = useState(user.subjectSpecialty || '');
  const [customSubject, setCustomSubject] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch groups once on mount for cohort picker and detect existing group
  useEffect(() => {
    let ignore = false;
    fetch('/api/groups?all=true')
      .then((res) => res.json())
      .then((data) => {
        if (!ignore && data?.groups && Array.isArray(data.groups)) {
          const mappedGroups: GroupOption[] = data.groups.map((g: any) => ({
            id: g.id || g._id || '',
            name: g.name || 'Unnamed Group',
            schoolName: g.schoolName || '',
            gradeLevel: g.gradeLevel || '',
            studentEmails: Array.isArray(g.studentEmails)
              ? g.studentEmails.map((e: any) => String(e).toLowerCase().trim())
              : [],
            description: g.description || ''
          }));
          setGroups(mappedGroups);

          // Find if user is in any group by email
          const userCleanEmail = (user.email || '').toLowerCase().trim();
          const existingGroup = mappedGroups.find(
            (g) => g.studentEmails && g.studentEmails.includes(userCleanEmail)
          );

          if (existingGroup) {
            setSelectedGroupId(existingGroup.id);
            setInitialGroupId(existingGroup.id);
            setSchoolName(existingGroup.schoolName || '');
            setGradeLevel(existingGroup.gradeLevel || '');
          } else if (user.schoolName || user.gradeLevel) {
            // Fallback: match by exact school and grade if possible
            const fallbackGroup = mappedGroups.find(
              (g) =>
                g.schoolName &&
                user.schoolName &&
                g.schoolName.toLowerCase() === user.schoolName.toLowerCase() &&
                (!user.gradeLevel || (g.gradeLevel && g.gradeLevel.toLowerCase() === user.gradeLevel.toLowerCase()))
            );
            if (fallbackGroup) {
              setSelectedGroupId(fallbackGroup.id);
              setInitialGroupId(fallbackGroup.id);
            }
          }
        }
      })
      .catch((err) => {
        console.error('Failed to load groups for user assignment:', err);
      });
    return () => {
      ignore = true;
    };
  }, [user.email, user.schoolName, user.gradeLevel]);

  // Handle selecting a group and auto-linking school & grade
  const handleSelectGroup = (groupId: string) => {
    setSelectedGroupId(groupId);
    if (!groupId) {
      setSchoolName('');
      setGradeLevel('');
      return;
    }
    const matched = groups.find((g) => g.id === groupId);
    if (matched) {
      setSchoolName(matched.schoolName || '');
      setGradeLevel(matched.gradeLevel || '');
    }
  };

  // Generate a random secure password for reset
  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
    let res = '';
    for (let i = 0; i < 10; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(res);
    setConfirmPassword(res);
    setShowPassword(true);
    setShowConfirmPassword(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }

    if (password.trim()) {
      if (password.trim().length < 6) {
        setError('New password must be at least 6 characters long.');
        return;
      }
      if (password.trim() !== confirmPassword.trim()) {
        setError('New password and confirmation do not match / Mật khẩu xác nhận không khớp.');
        return;
      }
    }

    // Auto-link school and grade from chosen group
    const matchedGroup = selectedGroupId ? groups.find((g) => g.id === selectedGroupId) : null;
    const effectiveSchool = matchedGroup ? (matchedGroup.schoolName || '').trim() : schoolName.trim();
    const effectiveGrade = matchedGroup ? (matchedGroup.gradeLevel || '').trim() : gradeLevel.trim();
    const effectiveSubject = subjectSpecialty === '__custom__' ? customSubject.trim() : subjectSpecialty.trim();

    setLoading(true);

    try {
      const payload: Record<string, any> = {
        displayName: displayName.trim(),
        email: cleanEmail,
        username: username.trim().toLowerCase().replace(/^@/, ''),
        role,
        status,
        schoolName: effectiveSchool,
        gradeLevel: effectiveGrade,
        subjectSpecialty: effectiveSubject,
        bio: bio.trim()
      };

      if (password.trim()) {
        payload.password = password.trim();
      }

      const res = await fetch(`/api/admin/users/${user._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to update user profile.');
        setLoading(false);
        return;
      }

      // Sync Group Membership
      const oldEmail = (user.email || '').trim().toLowerCase();
      try {
        if (initialGroupId && initialGroupId !== selectedGroupId) {
          // Remove from old group
          await fetch(`/api/groups/${initialGroupId}/members?email=${encodeURIComponent(oldEmail)}`, {
            method: 'DELETE'
          });
        }

        if (selectedGroupId && selectedGroupId !== initialGroupId) {
          // Add to new group
          await fetch(`/api/groups/${selectedGroupId}/members`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: cleanEmail })
          });
        } else if (selectedGroupId && selectedGroupId === initialGroupId && oldEmail !== cleanEmail) {
          // If email changed in same group, update membership
          await fetch(`/api/groups/${selectedGroupId}/members?email=${encodeURIComponent(oldEmail)}`, {
            method: 'DELETE'
          });
          await fetch(`/api/groups/${selectedGroupId}/members`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: cleanEmail })
          });
        }
      } catch (grpErr) {
        console.error('Failed to sync group membership on user update:', grpErr);
      }

      const updatedUser: UserItem = data.user || {
        ...user,
        ...payload
      };

      onUserUpdated(
        updatedUser,
        `User ${updatedUser.displayName || updatedUser.email} updated successfully.`
      );
      onClose();
    } catch (err: any) {
      setError(err.message || 'Network error updating user profile.');
    } finally {
      setLoading(false);
    }
  };

  return {
    email,
    setEmail,
    username,
    setUsername,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    generatePassword,
    role,
    setRole,
    status,
    setStatus,
    displayName,
    setDisplayName,
    schoolName,
    gradeLevel,
    subjectSpecialty,
    setSubjectSpecialty,
    customSubject,
    setCustomSubject,
    bio,
    setBio,
    groups,
    selectedGroupId,
    handleSelectGroup,
    loading,
    error,
    handleSubmit
  };
}
