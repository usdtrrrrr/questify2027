import { useState, useEffect } from 'react';
import { UserItem, UserStatus } from './types';
import { PRESET_SCHOOLS, PRESET_CLASSES, PRESET_SUBJECTS } from './presets';

interface UseEditUserFormOptions {
  user: UserItem;
  onUserUpdated: (user: UserItem, message: string) => void;
  onClose: () => void;
}

export function useEditUserForm({ user, onUserUpdated, onClose }: UseEditUserFormOptions) {
  // Groups state for cohort assignment if needed
  const [groups, setGroups] = useState<Array<{ id: string; name: string; schoolName?: string; gradeLevel?: string }>>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');

  // Form State initialized directly from user
  const [email, setEmail] = useState(user.email || '');
  const [username, setUsername] = useState(user.username || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<'user' | 'educator' | 'admin'>(user.role || 'user');
  const [status, setStatus] = useState<UserStatus>(user.status || 'active');
  const [displayName, setDisplayName] = useState(user.displayName || '');
  const [bio, setBio] = useState(user.bio || '');

  // School initial state
  const [schoolName, setSchoolName] = useState(() => {
    if (!user.schoolName) return '';
    return PRESET_SCHOOLS.includes(user.schoolName) ? user.schoolName : '__custom__';
  });
  const [customSchool, setCustomSchool] = useState(() => {
    if (!user.schoolName) return '';
    return PRESET_SCHOOLS.includes(user.schoolName) ? '' : user.schoolName;
  });

  // Grade initial state
  const [gradeLevel, setGradeLevel] = useState(() => {
    if (!user.gradeLevel) return '';
    return PRESET_CLASSES.includes(user.gradeLevel) ? user.gradeLevel : '__custom__';
  });
  const [customGrade, setCustomGrade] = useState(() => {
    if (!user.gradeLevel) return '';
    return PRESET_CLASSES.includes(user.gradeLevel) ? '' : user.gradeLevel;
  });

  // Subject specialty initial state
  const [subjectSpecialty, setSubjectSpecialty] = useState(() => {
    if (!user.subjectSpecialty) return '';
    return PRESET_SUBJECTS.includes(user.subjectSpecialty) ? user.subjectSpecialty : '__custom__';
  });
  const [customSubject, setCustomSubject] = useState(() => {
    if (!user.subjectSpecialty) return '';
    return PRESET_SUBJECTS.includes(user.subjectSpecialty) ? '' : user.subjectSpecialty;
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch groups once on mount for cohort picker
  useEffect(() => {
    let ignore = false;
    fetch('/api/groups?all=true')
      .then((res) => res.json())
      .then((data) => {
        if (!ignore && data?.groups && Array.isArray(data.groups)) {
          setGroups(
            data.groups.map((g: any) => ({
              id: g.id || g._id || '',
              name: g.name || 'Unnamed Group',
              schoolName: g.schoolName || '',
              gradeLevel: g.gradeLevel || ''
            }))
          );
        }
      })
      .catch((err) => {
        console.error('Failed to load groups for user assignment:', err);
      });
    return () => {
      ignore = true;
    };
  }, []);

  // Generate a random secure password for reset
  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
    let res = '';
    for (let i = 0; i < 10; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(res);
    setShowPassword(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }

    if (password.trim() && password.trim().length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    const effectiveSchool = schoolName === '__custom__' ? customSchool.trim() : schoolName.trim();
    const effectiveGrade = gradeLevel === '__custom__' ? customGrade.trim() : gradeLevel.trim();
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
    showPassword,
    setShowPassword,
    generatePassword,
    role,
    setRole,
    status,
    setStatus,
    displayName,
    setDisplayName,
    schoolName,
    setSchoolName,
    customSchool,
    setCustomSchool,
    gradeLevel,
    setGradeLevel,
    customGrade,
    setCustomGrade,
    subjectSpecialty,
    setSubjectSpecialty,
    customSubject,
    setCustomSubject,
    bio,
    setBio,
    groups,
    selectedGroupId,
    setSelectedGroupId,
    loading,
    error,
    handleSubmit
  };
}
