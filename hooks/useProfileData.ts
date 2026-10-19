import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { adminClientCache } from '@/lib/cache/adminClientCache';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import {
  resolveAccountCredentialType,
  type AccountCredentialType
} from '@/lib/utils/profile-helpers';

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
  credentialType?: AccountCredentialType;
  userStats?: UserStatsData | null;
  educatorStats?: EducatorStatsData | null;
  enrolledGroups?: EnrolledGroup[];
}

const PROFILE_CACHE_KEY = 'user:profile:current';

export function useProfileData() {
  const { data: session, status: authStatus, update: updateSession } = useSession();
  const { t } = useLanguage();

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
  const [credentialType, setCredentialType] = useState<AccountCredentialType>(
    () =>
      cached?.credentialType ||
      cached?.profile?.credentialType ||
      resolveAccountCredentialType({
        role: cached?.profile?.role || (session?.user as any)?.role,
        sessionAuthType: (session?.user as any)?.authType || null,
        email: cached?.profile?.email || session?.user?.email,
        username: cached?.profile?.username || (session?.user as any)?.username
      })
  );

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

  // Password / Login Code change form state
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
                const resolvedEmail = p.email || session?.user?.email || '';
                const resolvedUsername = p.username || (session?.user as any)?.username || '';
                const resolvedRole = p.role || (session?.user as any)?.role || 'user';
                setEmail(resolvedEmail);
                setUsername(resolvedUsername);
                setRole(resolvedRole);
                setCredentialType(
                  cachedEntry.credentialType ||
                    p.credentialType ||
                    resolveAccountCredentialType({
                      role: resolvedRole,
                      sessionAuthType: (session?.user as any)?.authType || null,
                      email: resolvedEmail,
                      username: resolvedUsername
                    })
                );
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
            throw new Error(t('profile.errLoadProfile'));
          }
          const data = await res.json();
          if (data.success && data.profile && isMounted) {
            const p = data.profile;
            const resolvedEmail = p.email || session?.user?.email || '';
            const resolvedUsername = p.username || (session?.user as any)?.username || '';
            const resolvedRole = p.role || (session?.user as any)?.role || 'user';
            const resolvedCredType: AccountCredentialType =
              data.credentialType ||
              p.credentialType ||
              resolveAccountCredentialType({
                role: resolvedRole,
                sessionAuthType: (session?.user as any)?.authType || null,
                email: resolvedEmail,
                username: resolvedUsername
              });

            adminClientCache.set(PROFILE_CACHE_KEY, {
              profile: p,
              credentialType: resolvedCredType,
              userStats: data.userStats || null,
              educatorStats: data.educatorStats || null,
              enrolledGroups: Array.isArray(data.enrolledGroups) ? data.enrolledGroups : []
            });

            setEmail(resolvedEmail);
            setUsername(resolvedUsername);
            setRole(resolvedRole);
            setCredentialType(resolvedCredType);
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
            setErrorMessage(err.message || t('profile.errLoadProfile'));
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
  }, [authStatus, session, t]);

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
        throw new Error(data.error || t('profile.saveError'));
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
        credentialType,
        userStats,
        educatorStats,
        enrolledGroups
      });

      if (updateSession) {
        await updateSession({
          displayName: updated.displayName,
          username: updated.username,
          avatarInitials: updated.avatarInitials
        });
      }

      setSuccessMessage(t('profile.saveSuccess'));
      setTimeout(() => {
        setSuccessMessage(null);
      }, 4000);
    } catch (err: any) {
      console.error('Save profile error:', err);
      setErrorMessage(err.message || t('profile.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    const isLoginCode = credentialType === 'login-code';

    if (!currentPassword.trim()) {
      setPasswordError(
        isLoginCode ? t('profile.errCurrentCodeRequired') : t('profile.errCurrentPasswordRequired')
      );
      return;
    }

    if (!newPassword.trim()) {
      setPasswordError(
        isLoginCode ? t('profile.errNewCodeRequired') : t('profile.errNewPasswordRequired')
      );
      return;
    }

    if (isLoginCode) {
      const cleanCurrent = currentPassword.trim().toUpperCase();
      const cleanNew = newPassword.trim().toUpperCase();
      const cleanConfirm = confirmPassword.trim().toUpperCase();

      if (!/^[A-Z0-9]{6}$/.test(cleanNew)) {
        setPasswordError(t('profile.errCodeFormat'));
        return;
      }
      if (cleanNew !== cleanConfirm) {
        setPasswordError(t('profile.errCodeMismatch'));
        return;
      }
      if (cleanCurrent === cleanNew) {
        setPasswordError(t('profile.errCodeSameAsCurrent'));
        return;
      }
    } else {
      if (newPassword.length < 6) {
        setPasswordError(t('profile.errPasswordMinLength'));
        return;
      }
      if (newPassword !== confirmPassword) {
        setPasswordError(t('profile.errPasswordMismatch'));
        return;
      }
      if (currentPassword === newPassword) {
        setPasswordError(t('profile.errPasswordSameAsCurrent'));
        return;
      }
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
          confirmPassword,
          credentialType
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(
          data.error || (isLoginCode ? t('profile.loginCodeError') : t('profile.passwordError'))
        );
      }

      setPasswordSuccess(
        isLoginCode ? t('profile.loginCodeSuccess') : t('profile.passwordSuccess')
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        setPasswordSuccess(null);
      }, 5000);
    } catch (err: any) {
      console.error('Credential change error:', err);
      setPasswordError(
        err.message || (isLoginCode ? t('profile.loginCodeError') : t('profile.passwordError'))
      );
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
    credentialType,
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
