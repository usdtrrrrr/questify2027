'use client';

import Link from 'next/link';
import {
  User,
  Mail,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  ArrowRight,
  Shield,
  Save,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { computeAvatarInitials } from '@/lib/utils/avatar';
import { useProfileData } from '@/hooks/useProfileData';
import { ProfileInfoForm } from '@/components/profile/ProfileInfoForm';
import { PasswordChangeForm } from '@/components/profile/PasswordChangeForm';
import { RoleCapabilitiesCard } from '@/components/profile/RoleCapabilitiesCard';
import { ProfileStatsSection } from '@/components/profile/ProfileStatsSection';

export default function ProfilePage() {
  const {
    authStatus,
    loading,
    saving,
    successMessage,
    errorMessage,
    userStats,
    educatorStats,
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
  } = useProfileData();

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

  const previewInitials = computeAvatarInitials(displayName, email);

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

        {/* Role-Specific Compact Stats Section */}
        <ProfileStatsSection
          role={role}
          userStats={userStats}
          educatorStats={educatorStats}
        />

        {/* Main Profile Form */}
        <form onSubmit={handleSave} className="space-y-6" id="profile-form">
          <ProfileInfoForm
            email={email}
            role={role}
            displayName={displayName}
            setDisplayName={setDisplayName}
            username={username}
            setUsername={setUsername}
            gradeLevel={gradeLevel}
            setGradeLevel={setGradeLevel}
            schoolName={schoolName}
            setSchoolName={setSchoolName}
            subjectSpecialty={subjectSpecialty}
            setSubjectSpecialty={setSubjectSpecialty}
            bio={bio}
            setBio={setBio}
            previewInitials={previewInitials}
          />

          <PasswordChangeForm
            currentPassword={currentPassword}
            setCurrentPassword={setCurrentPassword}
            newPassword={newPassword}
            setNewPassword={setNewPassword}
            confirmPassword={confirmPassword}
            setConfirmPassword={setConfirmPassword}
            showCurrentPassword={showCurrentPassword}
            setShowCurrentPassword={setShowCurrentPassword}
            showNewPassword={showNewPassword}
            setShowNewPassword={setShowNewPassword}
            showConfirmPassword={showConfirmPassword}
            setShowConfirmPassword={setShowConfirmPassword}
            passwordUpdating={passwordUpdating}
            passwordSuccess={passwordSuccess}
            setPasswordSuccess={setPasswordSuccess}
            passwordError={passwordError}
            setPasswordError={setPasswordError}
            handleChangePassword={handleChangePassword}
            handleResetPasswordForm={handleResetPasswordForm}
          />

          {/* Access and Permissions Capabilities Card */}
          <RoleCapabilitiesCard role={role} />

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
