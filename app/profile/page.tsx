'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  User,
  Mail,
  School,
  GraduationCap,
  BookOpen,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Lock,
  ArrowRight,
  Shield,
  ShieldCheck,
  Save,
  RotateCcw,
  Sparkles,
  FileText,
  KeyRound,
  FileQuestion,
  Users,
  Check,
  X,
  Trophy,
  TrendingUp,
  Target,
  BarChart2,
  Award,
  Eye,
  EyeOff,
  Key
} from 'lucide-react';
import { computeAvatarInitials } from '@/lib/utils/avatar';
import { getRolePermissions } from '@/lib/rolePermissions';

interface UserStatsData {
  totalAttempts: number;
  passedCount: number;
  passRate: number;
  averageScore: number;
  highestScore: number;
}

interface EducatorStatsData {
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

export default function ProfilePage() {
  const { data: session, status: authStatus, update: updateSession } = useSession();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Stats state
  const [userStats, setUserStats] = useState<UserStatsData | null>(null);
  const [educatorStats, setEducatorStats] = useState<EducatorStatsData | null>(null);

  // Form fields
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('user');
  const [displayName, setDisplayName] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [subjectSpecialty, setSubjectSpecialty] = useState('');
  const [bio, setBio] = useState('');

  // Initial fetched state to support "discard changes"
  const [initialData, setInitialData] = useState<{
    displayName: string;
    username: string;
    gradeLevel: string;
    schoolName: string;
    subjectSpecialty: string;
    bio: string;
  }>({
    displayName: '',
    username: '',
    gradeLevel: '',
    schoolName: '',
    subjectSpecialty: '',
    bio: ''
  });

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
        try {
          const res = await fetch('/api/profile');
          if (!res.ok) {
            throw new Error('Failed to load profile');
          }
          const data = await res.json();
          if (data.success && data.profile && isMounted) {
            const p = data.profile;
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

  const previewInitials = computeAvatarInitials(displayName, email);
  const rolePermissions = getRolePermissions(role);

  const getCapabilityIcon = (id: string) => {
    switch (id) {
      case 'taking_quests':
        return <Sparkles className="w-4 h-4 text-indigo-600" />;
      case 'creating_publishing_tests':
        return <BookOpen className="w-4 h-4 text-amber-600" />;
      case 'question_bank_management':
        return <FileQuestion className="w-4 h-4 text-purple-600" />;
      case 'user_management':
        return <Users className="w-4 h-4 text-blue-600" />;
      default:
        return <Shield className="w-4 h-4 text-slate-600" />;
    }
  };

  const hasChanges =
    displayName !== initialData.displayName ||
    username !== initialData.username ||
    gradeLevel !== initialData.gradeLevel ||
    schoolName !== initialData.schoolName ||
    subjectSpecialty !== initialData.subjectSpecialty ||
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
      } else {
        // default / student / user
        payload.gradeLevel = gradeLevel.trim();
        payload.schoolName = schoolName.trim();
        if (bio.trim()) payload.bio = bio.trim();
      }

      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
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
          'Accept': 'application/json'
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

  if (authStatus === 'loading' || (authStatus === 'authenticated' && loading)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 bg-white p-8 rounded-3xl shadow-sm border border-slate-200/80">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
          <p className="text-sm font-bold text-slate-600">Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (authStatus === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-center">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 font-black">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 mb-2">Authentication Required</h1>
          <p className="text-sm text-slate-600 mb-6">
            Please sign in to view and customize your Questify learning profile.
          </p>
          <Link
            href="/signin?callbackUrl=/profile"
            id="profile-signin-btn"
            className="inline-flex items-center justify-center gap-2 w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-sm transition-colors"
          >
            <span>Sign In to Continue</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  const getRoleBadge = (userRole: string) => {
    switch (userRole) {
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-50 text-purple-700 border border-purple-200 text-xs font-black uppercase tracking-wider rounded-lg">
            <Shield className="w-3.5 h-3.5" />
            Administrator
          </span>
        );
      case 'educator':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 text-xs font-black uppercase tracking-wider rounded-lg">
            <GraduationCap className="w-3.5 h-3.5" />
            Educator
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-black uppercase tracking-wider rounded-lg">
            <Sparkles className="w-3.5 h-3.5" />
            Student Learner
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20 pt-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        
        {/* Page Header with Avatar Banner */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm mb-6 relative overflow-hidden" id="profile-hero-card">
          <div className="absolute top-0 right-0 -mt-8 -mr-8 w-48 h-48 bg-indigo-50/70 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 relative z-10">
            {/* Avatar Circle with Derived Initials */}
            <div className="relative group">
              <div 
                id="profile-avatar-circle"
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center font-black text-2xl sm:text-3xl shadow-md ring-4 ring-indigo-50"
              >
                {previewInitials}
              </div>
              <div className="absolute -bottom-1.5 -right-1.5 p-1 bg-white rounded-lg shadow-sm border border-slate-100">
                <User className="w-3.5 h-3.5 text-indigo-600" />
              </div>
            </div>

            {/* User Title & Info */}
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight" id="profile-heading">
                  {displayName || username || email.split('@')[0]}
                </h1>
                {getRoleBadge(role)}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-500 font-medium">
                {username && (
                  <span className="flex items-center gap-1 font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                    <span>@{username}</span>
                  </span>
                )}
                <p className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{email}</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Notifications & Status Banners */}
        {successMessage && (
          <div 
            id="profile-success-banner"
            className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-3 animate-in fade-in duration-200"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <div className="text-sm font-bold">{successMessage}</div>
          </div>
        )}

        {errorMessage && (
          <div 
            id="profile-error-banner"
            className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-3 animate-in fade-in duration-200"
          >
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
            <div className="text-sm font-bold">{errorMessage}</div>
          </div>
        )}

        {/* Role 'user' Compact Stats Card */}
        {role === 'user' && (
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm mb-6" id="user-stats-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Trophy className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900" id="user-stats-heading">
                    Learning Activity & Performance
                  </h2>
                  <p className="text-xs text-slate-500">Condensed overview of your assessment attempts</p>
                </div>
              </div>
              <Link
                href="/results/history"
                id="user-stats-view-history-link"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/70 px-3 py-1.5 rounded-xl transition-colors self-start sm:self-auto"
              >
                <span>View Full History</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {userStats && userStats.totalAttempts > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5" id="user-stats-grid">
                {/* Total Attempts */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="stat-total-attempts">
                  <div className="w-10 h-10 rounded-xl bg-blue-100/70 text-blue-700 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500">Total Attempts</div>
                    <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="stat-total-attempts-value">
                      {userStats.totalAttempts}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                      {userStats.passedCount} passed assessments
                    </div>
                  </div>
                </div>

                {/* Pass Rate */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="stat-pass-rate">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100/70 text-emerald-700 flex items-center justify-center flex-shrink-0">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500">Pass Rate</div>
                    <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="stat-pass-rate-value">
                      {userStats.passRate}%
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                      Target: 75%+ passing score
                    </div>
                  </div>
                </div>

                {/* Average Score */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="stat-average-score">
                  <div className="w-10 h-10 rounded-xl bg-amber-100/70 text-amber-700 flex items-center justify-center flex-shrink-0">
                    <Target className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500">Average Score</div>
                    <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="stat-average-score-value">
                      {userStats.averageScore}%
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                      Personal Best: {userStats.highestScore}%
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-slate-50/60 border border-slate-200/70 text-center" id="user-stats-empty">
                <Sparkles className="w-8 h-8 text-indigo-400 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-800">No Quest Attempts Recorded Yet</p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Start your learning journey by completing interactive quizzes to unlock detailed performance metrics.
                </p>
                <Link
                  href="/levels"
                  id="user-stats-explore-link"
                  className="inline-flex items-center gap-1.5 mt-3.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
                >
                  <span>Explore Quests</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Role 'educator' Compact Stats Card */}
        {role === 'educator' && (
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm mb-6" id="educator-stats-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900" id="educator-stats-heading">
                    Educator Teaching Impact & Insights
                  </h2>
                  <p className="text-xs text-slate-500">
                    Aggregated student engagement across tests authored by you
                  </p>
                </div>
              </div>
              <Link
                href="/admin/tests"
                id="educator-stats-manage-tests-link"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-xl transition-colors self-start sm:self-auto"
              >
                <span>Manage Tests</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {educatorStats && educatorStats.totalTestsCreated > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5" id="educator-stats-grid">
                {/* Distinct Students */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="stat-distinct-students">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100/70 text-indigo-700 flex items-center justify-center flex-shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500">Students Reached</div>
                    <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="stat-distinct-students-value">
                      {educatorStats.distinctStudents}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                      Across {educatorStats.totalTestsCreated} created test{educatorStats.totalTestsCreated === 1 ? '' : 's'}
                    </div>
                  </div>
                </div>

                {/* Average Score Across Attempts */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="stat-educator-avg-score">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100/70 text-emerald-700 flex items-center justify-center flex-shrink-0">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500">Student Average Score</div>
                    <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="stat-educator-avg-score-value">
                      {educatorStats.averageScore}%
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                      Across {educatorStats.totalAttempts} student attempt{educatorStats.totalAttempts === 1 ? '' : 's'}
                    </div>
                  </div>
                </div>

                {/* Most Attempted Assessment */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="stat-most-attempted">
                  <div className="w-10 h-10 rounded-xl bg-amber-100/70 text-amber-700 flex items-center justify-center flex-shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-500">Most-Attempted Test</div>
                    <div className="text-sm font-black text-slate-900 leading-snug mt-0.5 truncate" title={educatorStats.mostAttemptedAssessment?.title || 'None'} id="stat-most-attempted-value">
                      {educatorStats.mostAttemptedAssessment?.title || 'No attempts yet'}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium mt-0.5 truncate">
                      {educatorStats.mostAttemptedAssessment 
                        ? `${educatorStats.mostAttemptedAssessment.attemptCount} completed submission${educatorStats.mostAttemptedAssessment.attemptCount === 1 ? '' : 's'}`
                        : 'Awaiting student submissions'}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-slate-50/60 border border-slate-200/70 text-center" id="educator-stats-empty">
                <BookOpen className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-800">No Teaching Assessments Created Yet</p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Author and publish interactive tests to start collecting student performance metrics and engagement insights.
                </p>
                <Link
                  href="/editor"
                  id="educator-stats-create-link"
                  className="inline-flex items-center gap-1.5 mt-3.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
                >
                  <span>Create Assessment</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Role 'admin' Compact Dual Stats Card */}
        {role === 'admin' && (
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm mb-6" id="admin-stats-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                  <BarChart2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900" id="admin-stats-heading">
                    System & Assessment Overview
                  </h2>
                  <p className="text-xs text-slate-500">Administrative activity & authored test performance</p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <Link
                  href="/admin/users"
                  id="admin-stats-manage-users-link"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 hover:text-purple-800 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-xl transition-colors"
                >
                  <span>User Manager</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/admin/tests"
                  id="admin-stats-manage-tests-link"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl transition-colors"
                >
                  <span>Tests</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5" id="admin-stats-grid">
              <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="admin-stat-tests-created">
                <div className="w-10 h-10 rounded-xl bg-purple-100/70 text-purple-700 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">Authored Assessments</div>
                  <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="admin-stat-tests-created-value">
                    {educatorStats?.totalTestsCreated ?? 0}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    {educatorStats?.totalAttempts ?? 0} total submissions
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="admin-stat-distinct-students">
                <div className="w-10 h-10 rounded-xl bg-indigo-100/70 text-indigo-700 flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">Students Reached</div>
                  <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="admin-stat-distinct-students-value">
                    {educatorStats?.distinctStudents ?? 0}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    Avg student score: {educatorStats?.averageScore ?? 0}%
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5" id="admin-stat-personal-attempts">
                <div className="w-10 h-10 rounded-xl bg-emerald-100/70 text-emerald-700 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">Personal Quiz Runs</div>
                  <div className="text-2xl font-black text-slate-900 leading-tight mt-0.5" id="admin-stat-personal-attempts-value">
                    {userStats?.totalAttempts ?? 0}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    Pass rate: {userStats?.passRate ?? 0}%
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Profile Form */}
        <form onSubmit={handleSave} className="space-y-6" id="profile-form">
          
          {/* Card 1: Account Details (Read-Only) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm" id="account-info-card">
            <div className="flex items-center gap-2.5 pb-4 mb-6 border-b border-slate-100">
              <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center font-bold">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900">Account Credentials</h2>
                <p className="text-xs text-slate-500">Managed login parameters</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Email (Read-Only) */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    id="profile-email-input"
                    value={email}
                    disabled
                    className="w-full px-3.5 py-2.5 bg-slate-50 text-slate-500 border border-slate-200 rounded-xl text-sm font-semibold cursor-not-allowed select-none pl-9"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3.5" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Primary identifier used for security authentication and notifications.
                </p>
              </div>

              {/* Account Role (Read-Only) */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  System Role
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="profile-role-input"
                    value={role.toUpperCase()}
                    disabled
                    className="w-full px-3.5 py-2.5 bg-slate-50 text-slate-500 border border-slate-200 rounded-xl text-sm font-semibold cursor-not-allowed select-none pl-9 capitalize"
                  />
                  <Shield className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3.5" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Role assignments and elevated privileges are administered centrally.
                </p>
              </div>
            </div>
          </div>

          {/* Card 2: Change Password (Interactive) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm" id="change-password-card">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900" id="change-password-heading">Change Password</h2>
                  <p className="text-xs text-slate-500">Update your login password securely</p>
                </div>
              </div>
            </div>

            {/* Password Feedback Alerts */}
            {passwordSuccess && (
              <div 
                className="p-4 mb-5 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-medium flex items-center gap-2.5 shadow-2xs"
                id="password-success-alert"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span className="flex-1">{passwordSuccess}</span>
                <button 
                  type="button" 
                  onClick={() => setPasswordSuccess(null)}
                  className="p-1 hover:bg-emerald-100 rounded-lg text-emerald-600 cursor-pointer transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {passwordError && (
              <div 
                className="p-4 mb-5 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs font-medium flex items-center gap-2.5 shadow-2xs"
                id="password-error-alert"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span className="flex-1">{passwordError}</span>
                <button 
                  type="button" 
                  onClick={() => setPasswordError(null)}
                  className="p-1 hover:bg-rose-100 rounded-lg text-rose-600 cursor-pointer transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="space-y-4" id="password-change-fields">
              {/* Current Password */}
              <div>
                <label 
                  htmlFor="current-password-input"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    id="current-password-input"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter your existing password"
                    autoComplete="current-password"
                    className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-amber-600 focus:border-amber-600 transition-all pl-9 pr-10"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
                    aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                  >
                    {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Required to verify your account identity before applying changes.
                </p>
              </div>

              {/* New Password & Confirm Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {/* New Password */}
                <div>
                  <label 
                    htmlFor="new-password-input"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      id="new-password-input"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      autoComplete="new-password"
                      className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-amber-600 focus:border-amber-600 transition-all pl-9 pr-10"
                    />
                    <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
                      aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Must be at least 6 characters.
                  </p>
                </div>

                {/* Confirm New Password */}
                <div>
                  <label 
                    htmlFor="confirm-password-input"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      id="confirm-password-input"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      autoComplete="new-password"
                      className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-amber-600 focus:border-amber-600 transition-all pl-9 pr-10"
                    />
                    <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Ensure this matches your new password exactly.
                  </p>
                </div>
              </div>

              {/* Password Action Buttons */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                {(currentPassword || newPassword || confirmPassword) && (
                  <button
                    type="button"
                    id="reset-password-form-btn"
                    onClick={handleResetPasswordForm}
                    disabled={passwordUpdating}
                    className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                  >
                    Clear Fields
                  </button>
                )}
                <button
                  type="button"
                  id="change-password-submit-btn"
                  onClick={handleChangePassword}
                  disabled={passwordUpdating || !currentPassword || !newPassword || !confirmPassword}
                  className={`ml-auto px-5 py-2.5 text-xs font-black rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 ${
                    currentPassword && newPassword && confirmPassword
                      ? 'bg-amber-600 hover:bg-amber-700 text-white cursor-pointer hover:shadow-md'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {passwordUpdating ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Update Password</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Card 3: Personal Profile Details (Editable) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm" id="personal-info-card">
            <div className="flex items-center gap-2.5 pb-4 mb-6 border-b border-slate-100">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <User className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900">Personal Details</h2>
                <p className="text-xs text-slate-500">Visible to educators and classmates</p>
              </div>
            </div>

            <div className="space-y-5">
              {/* Display Name & Username Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Display Name */}
                <div>
                  <label 
                    htmlFor="profile-display-name-input"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    Display Name
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      id="profile-display-name-input"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Alex Johnson"
                      maxLength={60}
                      className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all pl-9"
                    />
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Your preferred public name. Initials ({previewInitials}) are auto-generated.
                  </p>
                </div>

                {/* Username */}
                <div>
                  <label 
                    htmlFor="profile-username-input"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 font-bold text-sm">
                      @
                    </span>
                    <input
                      type="text"
                      id="profile-username-input"
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                      placeholder="e.g. alex_runner"
                      maxLength={24}
                      pattern="^[a-zA-Z0-9_-]{3,24}$"
                      className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all pl-8 lowercase"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Unique handle for quick sign-in and assessment identification.
                  </p>
                </div>
              </div>

              {/* Role-Specific Fields: Student/User */}
              {role === 'user' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-slate-100">
                  {/* Grade Level */}
                  <div>
                    <label 
                      htmlFor="profile-grade-level-input"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                    >
                      Grade Level / Educational Stage
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        id="profile-grade-level-input"
                        value={gradeLevel}
                        onChange={(e) => setGradeLevel(e.target.value)}
                        placeholder="e.g. 10th Grade, AP Chem"
                        maxLength={50}
                        className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all pl-9"
                      />
                      <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Current year or curriculum focus.
                    </p>
                  </div>

                  {/* School / Institution Name */}
                  <div>
                    <label 
                      htmlFor="profile-school-name-input"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                    >
                      School / Institution Name
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        id="profile-school-name-input"
                        value={schoolName}
                        onChange={(e) => setSchoolName(e.target.value)}
                        placeholder="e.g. Lincoln Science High"
                        maxLength={80}
                        className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-all pl-9"
                      />
                      <School className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      School, college, or learning academy name.
                    </p>
                  </div>
                </div>
              )}

              {/* Role-Specific Fields: Educator */}
              {role === 'educator' && (
                <div className="space-y-5 pt-2 border-t border-slate-100">
                  {/* Subject Specialty */}
                  <div>
                    <label 
                      htmlFor="profile-subject-specialty-input"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                    >
                      Subject Specialty & Teaching Domain
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        id="profile-subject-specialty-input"
                        value={subjectSpecialty}
                        onChange={(e) => setSubjectSpecialty(e.target.value)}
                        placeholder="e.g. AP Chemistry, Molecular Biology & Physics"
                        maxLength={100}
                        className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-amber-600 focus:border-amber-600 transition-all pl-9"
                      />
                      <BookOpen className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Primary subject areas you design assessments for.
                    </p>
                  </div>

                  {/* Educator Bio */}
                  <div>
                    <label 
                      htmlFor="profile-bio-input"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                    >
                      Educator Bio & Background
                    </label>
                    <div className="relative">
                      <textarea
                        id="profile-bio-input"
                        rows={3}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Share a brief overview of your teaching background, department, or office hours..."
                        maxLength={500}
                        className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-amber-600 focus:border-amber-600 transition-all pl-9"
                      />
                      <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                    </div>
                    <div className="flex justify-between items-center mt-1 text-[11px] text-slate-400">
                      <span>Brief notes or curriculum background</span>
                      <span>{bio.length}/500</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Admin Bio / Notes */}
              {role === 'admin' && (
                <div className="pt-2 border-t border-slate-100">
                  <label 
                    htmlFor="profile-admin-bio-input"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                  >
                    Administrator Profile Notes
                  </label>
                  <div className="relative">
                    <textarea
                      id="profile-admin-bio-input"
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Administrative notes, contact info, or system responsibilities..."
                      maxLength={500}
                      className="w-full px-3.5 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-purple-600 focus:border-purple-600 transition-all pl-9"
                    />
                    <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                  </div>
                  <div className="flex justify-between items-center mt-1 text-[11px] text-slate-400">
                    <span>Internal administrator bio</span>
                    <span>{bio.length}/500</span>
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Card 3: Your Access & Permissions (Read-Only) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm" id="access-permissions-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900" id="access-permissions-heading">
                    Your Access & Permissions
                  </h2>
                  <p className="text-xs text-slate-500">{rolePermissions.description}</p>
                </div>
              </div>
              <div className="self-start sm:self-auto">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded-lg border border-slate-200" id="access-permissions-badge">
                  <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                  {rolePermissions.badgeLabel}
                </span>
              </div>
            </div>

            {/* Permissions List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5" id="permissions-grid">
              {rolePermissions.capabilities.map((cap) => (
                <div
                  key={cap.id}
                  id={`permission-item-${cap.id}`}
                  className={`p-4 rounded-2xl border transition-colors flex flex-col justify-between gap-3 ${
                    cap.allowed
                      ? 'bg-emerald-50/40 border-emerald-200/80'
                      : 'bg-slate-50/70 border-slate-200/70 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                          cap.allowed ? 'bg-white shadow-2xs' : 'bg-slate-200/60'
                        }`}
                      >
                        {getCapabilityIcon(cap.id)}
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                          {cap.title}
                        </h3>
                        <p className="text-xs text-slate-600 font-normal mt-0.5 leading-relaxed">
                          {cap.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-black/5 text-[11px]">
                    <span className="text-slate-500 font-medium">Capability Status</span>
                    {cap.allowed ? (
                      <span
                        id={`permission-status-${cap.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-100/80 text-emerald-800 font-bold border border-emerald-200"
                      >
                        <Check className="w-3 h-3 text-emerald-700 stroke-[3]" />
                        Granted
                      </span>
                    ) : (
                      <span
                        id={`permission-status-${cap.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-200/80 text-slate-600 font-semibold border border-slate-300/80"
                      >
                        <Lock className="w-3 h-3 text-slate-400" />
                        Restricted
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Form Actions Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              {hasChanges && (
                <button
                  type="button"
                  id="profile-discard-btn"
                  onClick={handleReset}
                  disabled={saving}
                  className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Discard Changes</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <Link
                href="/results/history"
                id="profile-view-history-link"
                className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-white rounded-xl transition-colors hidden sm:inline-flex items-center gap-1.5"
              >
                <span>My History</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>

              <button
                type="submit"
                id="profile-save-btn"
                disabled={saving || !hasChanges}
                className={`flex-1 sm:flex-none px-6 py-2.5 text-xs font-black rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 ${
                  hasChanges
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer hover:shadow-md'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Profile...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Profile</span>
                  </>
                )}
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
}
