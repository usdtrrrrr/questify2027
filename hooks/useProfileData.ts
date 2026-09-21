import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { adminClientCache } from '@/lib/cache/adminClientCache';

export interface UserStatsData {
  totalAttempts: number;
  passedCount: number;
  passRate: number;
  averageScore: number;
  highestScore: number;
}

export interface EducatorStatsData {
  totalTestsCreated: number;
  totalAttempts: number;
  distinctStudents: number;
  averageScore: number;
  mostAttemptedAssessment: {
    testId: string;
    title: string;
    attemptCount: number;
  } | null;
}

export interface ProfileFormData {
  displayName: string;
  username: string;
  gradeLevel: string;
  schoolName: string;
  subjectSpecialty: string;
  bio: string;
}

export interface EnrolledGroup {
  _id: string;
  id: string;
  name: string;
  schoolName?: string;
  gradeLevel?: string;
  studentEmails?: string[];
  studentCount?: number;
  description?: string;
}

interface CachedProfilePayload {
  profile: any;
  userStats?: UserStatsData | null;
  educatorStats?: EducatorStatsData | null;
  enrolledGroups?: EnrolledGroup[];
}

const PROFILE_CACHE_KEY = 'user:profile:current';

export function useProfileData() {
  const { data: session, status: authStatus, update: updateSession } = useSession();

  const cached = adminClientCache.getData<CachedProfilePayload>(PROFILE_CACHE_KEY);

  const [loading, setLoading] = useState(() => !cached && !adminClientCache.has(PROFILE_CACHE_KEY));
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Stats state
  const [userStats, setUserStats] = useState<UserStatsData | null>(() => cached?.userStats || null);
  const [educatorStats, setEducatorStats] = useState<EducatorStatsData | null>(() => cached?.educatorStats || null);
  const [enrolledGroups, setEnrolledGroups] = useState<EnrolledGroup[]>(() => cached?.enrolledGroups || []);

  // Read-only account credentials from session/profile
  const [email, setEmail] = useState(() => cached?.profile?.email || '');
  const [role, setRole] = useState(() => cached?.profile?.role || 'user');

  // Form fields
  const [displayName, setDisplayName] = useState(() => cached?.profile?.displayName || '');
  const [username, setUsername] = useState(() => cached?.profile?.username || '');
  const [gradeLevel, setGradeLevel] = useState(() => cached?.profile?.gradeLevel || '');
  const [schoolName, setSchoolName] = useState(() => cached?.profile?.schoolName || '');
  const [subjectSpecialty, setSubjectSpecialty] = useState(() => cached?.profile?.subjectSpecialty || '');
  const [bio, setBio] = useState(() => cached?.profile?.bio || '');

  // Initial fetched state to track changes and support reset
  const [initialData, setInitialData] = useState<ProfileFormData>(() => ({
    displayName: cached?.profile?.displayName || '',
    username: cached?.profile?.username || '',
    gradeLevel: cached?.profile?.gradeLevel || '',
    schoolName: cached?.profile?.schoolName || '',
    subjectSpecialty: cached?.profile?.subjectSpecialty || '',
    bio: cached?.profile?.bio || ''
  }));

  // Password change form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordUpdating, setPasswordUpdating] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      if (authStatus === 'unauthenticated') {
        if (isMounted) setLoading(false);
        return;
      }
      if (authStatus === 'authenticated') {
        const cachedEntry = adminClientCache.getData<CachedProfilePayload>(PROFILE_CACHE_KEY);
        if (cachedEntry) {
          Promise.resolve().then(() => {
            if (isMounted) {
              const p = cachedEntry.profile;
              if (p) {
                setEmail(p.email || session?.user?.email || '');
                setUsername(p.username || (session?.user as any)?.username || '');
                setRole(p.role || (session?.user as any)?.role || 'user');
                setDisplayName(p.displayName || '');
                setGradeLevel(p.gradeLevel || '');
                setSchoolName(p.schoolName || '');
                setSubjectSpecialty(p.subjectSpecialty || '');
                setBio(p.bio || '');
                setInitialData({
                  displayName: p.displayName || '',
                  username: p.username || '',
                  gradeLevel: p.gradeLevel || '',
                  schoolName: p.schoolName || '',
                  subjectSpecialty: p.subjectSpecialty || '',
                  bio: p.bio || ''
                });
              }
              if (cachedEntry.userStats) setUserStats(cachedEntry.userStats);
              if (cachedEntry.educatorStats) setEducatorStats(cachedEntry.educatorStats);
              if (cachedEntry.enrolledGroups) setEnrolledGroups(cachedEntry.enrolledGroups);
              setLoading(false);
            }
          });
        }

        try {
          const res = await fetch('/api/profile');
          if (!res.ok) {
            throw new Error('Failed to load profile');
          }
          const data = await res.json();
          if (data.success && data.profile && isMounted) {
            const p = data.profile;
            adminClientCache.set(PROFILE_CACHE_KEY, {
              profile: p,
              userStats: data.userStats || null,
              educatorStats: data.educatorStats || null,
              enrolledGroups: Array.isArray(data.enrolledGroups) ? data.enrolledGroups : []
            });

            setEmail(p.email || session?.user?.email || '');
            setUsername(p.username || (session?.user as any)?.username || '');
            setRole(p.role || (session?.user as any)?.role || 'user');
            setDisplayName(p.displayName || '');
            setGradeLevel(p.gradeLevel || '');
            setSchoolName(p.schoolName || '');
            setSubjectSpecialty(p.subjectSpecialty || '');
            setBio(p.bio || '');

            if (data.userStats) {
              setUserStats(data.userStats);
            }
            if (data.educatorStats) {
              setEducatorStats(data.educatorStats);
            }
            if (Array.isArray(data.enrolledGroups)) {
              setEnrolledGroups(data.enrolledGroups);
            }

            setInitialData({
              displayName: p.displayName || '',
              username: p.username || '',
              gradeLevel: p.gradeLevel || '',
              schoolName: p.schoolName || '',
              subjectSpecialty: p.subjectSpecialty || '',
              bio: p.bio || ''
            });
          }
        } catch (err: any) {
          console.error('Error fetching profile:', err);
          if (isMounted) {
            setErrorMessage(err.message || 'Error loading profile details');
          }
        } finally {
          if (isMounted) setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [authStatus, session]);

  const hasChanges =
    displayName !== initialData.displayName ||
    username !== initialData.username ||
    (role !== 'user' && (
      gradeLevel !== initialData.gradeLevel ||
      schoolName !== initialData.schoolName
    )) ||
    (role === 'educator' && subjectSpecialty !== initialData.subjectSpecialty) ||
    bio !== initialData.bio;

  const handleReset = () => {
    setDisplayName(initialData.displayName);
    setUsername(initialData.username);
    setGradeLevel(initialData.gradeLevel);
    setSchoolName(initialData.schoolName);
    setSubjectSpecialty(initialData.subjectSpecialty);
    setBio(initialData.bio);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const payload: Record<string, string> = {
        displayName: displayName.trim(),
        username: username.trim().toLowerCase()
      };

      if (role === 'educator') {
        payload.subjectSpecialty = subjectSpecialty.trim();
        payload.bio = bio.trim();
      } else if (role === 'admin') {
        payload.gradeLevel = gradeLevel.trim();
        payload.schoolName = schoolName.trim();
        if (bio.trim()) payload.bio = bio.trim();
      } else {
        // user (student) role: strictly cannot modify group, schoolName, or gradeLevel
      }

      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save profile');
      }

      const updated = data.profile;
      setDisplayName(updated.displayName || '');
      setUsername(updated.username || '');
      setGradeLevel(updated.gradeLevel || '');
      setSchoolName(updated.schoolName || '');
      setSubjectSpecialty(updated.subjectSpecialty || '');
      setBio(updated.bio || '');

      setInitialData({
        displayName: updated.displayName || '',
        username: updated.username || '',
        gradeLevel: updated.gradeLevel || '',
        schoolName: updated.schoolName || '',
        subjectSpecialty: updated.subjectSpecialty || '',
        bio: updated.bio || ''
      });

      adminClientCache.set(PROFILE_CACHE_KEY, {
        profile: updated,
        userStats,
        educatorStats,
        enrolledGroups
      });

      // Update client session state
      if (updateSession) {
        await updateSession({
          displayName: updated.displayName,
          username: updated.username,
          avatarInitials: updated.avatarInitials
        });
      }

      setSuccessMessage('Profile saved successfully!');
      setTimeout(() => {
        setSuccessMessage(null);
      }, 4000);
    } catch (err: any) {
      console.error('Save profile error:', err);
      setErrorMessage(err.message || 'Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }

    if (!newPassword) {
      setPasswordError('Please enter a new password.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError('New password must be different from your current password.');
      return;
    }

    try {
      setPasswordUpdating(true);
      const res = await fetch('/api/profile/password', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update password.');
      }

      setPasswordSuccess('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        setPasswordSuccess(null);
      }, 5000);
    } catch (err: any) {
      console.error('Password change error:', err);
      setPasswordError(err.message || 'Failed to update password. Please verify your current password.');
    } finally {
      setPasswordUpdating(false);
    }
  };

  const handleResetPasswordForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError(null);
    setPasswordSuccess(null);
  };

  return {
    authStatus,
    loading,
    saving,
    successMessage,
    setSuccessMessage,
    errorMessage,
    setErrorMessage,
    userStats,
    educatorStats,
    enrolledGroups,
    email,
    role,
    displayName,
    setDisplayName,
    username,
    setUsername,
    gradeLevel,
    setGradeLevel,
    schoolName,
    setSchoolName,
    subjectSpecialty,
    setSubjectSpecialty,
    bio,
    setBio,
    hasChanges,
    handleReset,
    handleSave,
    // Password change fields
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    showCurrentPassword,
    setShowCurrentPassword,
    showNewPassword,
    setShowNewPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    passwordUpdating,
    passwordSuccess,
    setPasswordSuccess,
    passwordError,
    setPasswordError,
    handleChangePassword,
    handleResetPasswordForm
  };
}
