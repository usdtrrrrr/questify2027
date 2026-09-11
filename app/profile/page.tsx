'use client';

import { useState } from 'react';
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
import { useProfile } from '@/hooks/useProfile';
import { ProfileInfoForm } from '@/components/profile/ProfileInfoForm';
import { PasswordChangeForm } from '@/components/profile/PasswordChangeForm';
import { RoleCapabilitiesCard } from '@/components/profile/RoleCapabilitiesCard';
import { ProfileStatsSection } from '@/components/profile/ProfileStatsSection';
import { UserRoleBadge } from '@/components/UserRoleBadge';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function ProfilePage() {
  const { t, locale } = useLanguage();
  const [activeTab, setActiveTab] = useState<'overview' | 'settings' | 'security'>('overview');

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
  } = useProfile();

  if (authStatus === 'loading' || (authStatus === 'authenticated' && loading)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 bg-card p-8 rounded-3xl shadow-sm border border-border">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-sm font-bold text-muted-foreground">{t('profile.loading')}</p>
        </div>
      </div>
    );
  }

  if (authStatus === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-card rounded-3xl p-8 border border-border shadow-sm text-center">
          <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-4 font-black">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-foreground mb-2">{t('profile.authRequiredTitle')}</h1>
          <p className="text-sm text-muted-foreground mb-6">
            {t('profile.authRequiredDesc')}
          </p>
          <Link
            href="/signin?callbackUrl=/profile"
            id="profile-signin-btn"
            className="inline-flex items-center justify-center gap-2 w-full py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm rounded-xl shadow-sm transition-colors cursor-pointer"
          >
            <span>{t('profile.signInBtn')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  const previewInitials = computeAvatarInitials(displayName, email);

  return (
    <div className="min-h-screen bg-background pb-20 pt-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Page Header with Avatar Banner */}
        <div className="bg-card rounded-3xl p-6 sm:p-8 border border-border shadow-sm mb-6 relative overflow-hidden" id="profile-hero-card">
          <div className="absolute top-0 right-0 -mt-8 -mr-8 w-48 h-48 bg-primary/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 relative z-10">
            {/* Avatar Circle with Derived Initials */}
            <div className="relative group">
              <div 
                id="profile-avatar-circle"
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center font-black text-2xl sm:text-3xl shadow-md ring-4 ring-primary/10"
              >
                {previewInitials}
              </div>
              <div className="absolute -bottom-1.5 -right-1.5 p-1 bg-card rounded-lg shadow-sm border border-border">
                <User className="w-3.5 h-3.5 text-primary" />
              </div>
            </div>

            {/* User Title & Info */}
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight" id="profile-heading">
                  {displayName || username || email.split('@')[0]}
                </h1>
                <UserRoleBadge role={role} />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-muted-foreground font-medium">
                {username && (
                  <span className="flex items-center gap-1 font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                    <span>@{username}</span>
                  </span>
                )}
                <p className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>{email}</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation Bar */}
        <div className="flex border-b border-border mb-6 overflow-x-auto no-scrollbar gap-2 sm:gap-6" id="profile-tabs-nav">
          <button
            type="button"
            id="profile-tab-overview"
            onClick={() => setActiveTab('overview')}
            className={`pb-3 px-3 text-sm transition-colors whitespace-nowrap flex items-center gap-2 cursor-pointer ${
              activeTab === 'overview'
                ? 'border-b-2 border-primary text-primary font-bold'
                : 'text-muted-foreground hover:text-foreground font-medium'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{locale === 'vi' ? 'Tổng quan' : 'Overview'}</span>
          </button>

          <button
            type="button"
            id="profile-tab-settings"
            onClick={() => setActiveTab('settings')}
            className={`pb-3 px-3 text-sm transition-colors whitespace-nowrap flex items-center gap-2 cursor-pointer ${
              activeTab === 'settings'
                ? 'border-b-2 border-primary text-primary font-bold'
                : 'text-muted-foreground hover:text-foreground font-medium'
            }`}
          >
            <User className="w-4 h-4" />
            <span>{locale === 'vi' ? 'Cài đặt' : 'Settings'}</span>
          </button>

          <button
            type="button"
            id="profile-tab-security"
            onClick={() => setActiveTab('security')}
            className={`pb-3 px-3 text-sm transition-colors whitespace-nowrap flex items-center gap-2 cursor-pointer ${
              activeTab === 'security'
                ? 'border-b-2 border-primary text-primary font-bold'
                : 'text-muted-foreground hover:text-foreground font-medium'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>{locale === 'vi' ? 'Bảo mật' : 'Security'}</span>
          </button>
        </div>

        {/* Notifications & Status Banners */}
        {successMessage && (
          <div 
            id="profile-success-banner"
            className="mb-6 p-4 rounded-2xl bg-success/10 border border-success/20 text-success flex items-center gap-3 animate-in fade-in duration-200"
          >
            <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
            <div className="text-sm font-bold">{successMessage}</div>
          </div>
        )}

        {errorMessage && (
          <div 
            id="profile-error-banner"
            className="mb-6 p-4 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive flex items-center gap-3 animate-in fade-in duration-200"
          >
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
            <div className="text-sm font-bold">{errorMessage}</div>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6" id="profile-tab-content-overview">
            {/* Role-Specific Compact Stats Section */}
            <ProfileStatsSection
              role={role}
              userStats={userStats}
              educatorStats={educatorStats}
            />

            {/* Call to Action Card: Learning History */}
            <div 
              className="p-6 rounded-3xl bg-card border border-border shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              id="profile-history-cta-card"
            >
              <div className="space-y-1">
                <h2 className="text-base sm:text-lg font-bold text-foreground">
                  {locale === 'vi' ? 'Lịch sử học tập' : 'Learning History'}
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {t('profile.learningActivityDesc') || (locale === 'vi' ? 'Xem lại toàn bộ kết quả bài kiểm tra và tiến độ luyện tập của bạn.' : 'Review all your past assessment attempts, scores, and practice progress.')}
                </p>
              </div>
              <Link
                href="/results/history"
                id="profile-overview-history-link"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-bold rounded-xl shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{t('history.title')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {/* TAB 2: SETTINGS (PROFILE INFO FORM) */}
        {activeTab === 'settings' && (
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

            {/* Form Actions Footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                {hasChanges && (
                  <button
                    type="button"
                    id="profile-discard-btn"
                    onClick={handleReset}
                    disabled={saving}
                    className="px-4 py-2.5 bg-card hover:bg-muted text-foreground text-xs font-bold rounded-xl border border-border shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t('profile.discardChanges')}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  type="submit"
                  id="profile-save-btn"
                  disabled={saving || !hasChanges}
                  className={`flex-1 sm:flex-none px-6 py-2.5 text-xs font-black rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 ${
                    hasChanges
                      ? 'bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer hover:shadow-md'
                      : 'bg-muted text-muted-foreground cursor-not-allowed'
                  }`}
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t('profile.savingProfileBtn')}</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>{t('profile.saveProfileBtn')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* TAB 3: SECURITY (PASSWORD & CAPABILITIES) */}
        {activeTab === 'security' && (
          <div className="space-y-6" id="profile-tab-content-security">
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
          </div>
        )}
      </div>
    </div>
  );
}
