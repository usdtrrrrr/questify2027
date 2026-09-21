'use client';

import { useProfile } from '@/hooks/useProfile';
import { computeAvatarInitials } from '@/lib/utils/avatar';
import { ProfileTabsNav, ProfileTabKey } from '@/components/profile/ProfileTabsNav';
import { ProfileHeroCard } from '@/components/profile/ProfileHeroCard';
import { 
  ProfileLoadingState, 
  ProfileAuthRequiredState, 
  ProfileFeedbackBanners, 
  ProfileOverviewHistoryCard 
} from '@/components/profile/ProfileStatusStates';
import { ProfileInfoForm } from '@/components/profile/ProfileInfoForm';
import { PasswordChangeForm } from '@/components/profile/PasswordChangeForm';
import { RoleCapabilitiesCard } from '@/components/profile/RoleCapabilitiesCard';
import { ProfileStatsSection } from '@/components/profile/ProfileStatsSection';
import { RotateCcw, Save, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function ProfilePage() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<ProfileTabKey>('overview');

  const {
    authStatus,
    loading,
    saving,
    successMessage,
    errorMessage,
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
    return <ProfileLoadingState />;
  }

  if (authStatus === 'unauthenticated') {
    return <ProfileAuthRequiredState />;
  }

  const previewInitials = computeAvatarInitials(displayName, email);

  return (
    <div className="min-h-screen bg-paper pb-20 pt-8" id="profile-page">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Header Hero Banner */}
        <ProfileHeroCard
          previewInitials={previewInitials}
          displayName={displayName}
          username={username}
          email={email}
          role={role}
        />

        {/* Tab Navigation */}
        <ProfileTabsNav activeTab={activeTab} setActiveTab={setActiveTab} />

        {/* Feedback Banners */}
        <ProfileFeedbackBanners 
          successMessage={successMessage} 
          errorMessage={errorMessage} 
        />

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6" id="profile-tab-content-overview">
            <ProfileStatsSection
              role={role}
              userStats={userStats}
              educatorStats={educatorStats}
            />
            <ProfileOverviewHistoryCard />
          </div>
        )}

        {/* TAB 2: SETTINGS */}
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
              enrolledGroups={enrolledGroups}
            />

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                {hasChanges && (
                  <button
                    type="button"
                    id="profile-discard-btn"
                    onClick={handleReset}
                    disabled={saving}
                    className="px-4 py-2.5 bg-white hover:bg-slate-50 text-ink text-xs font-bold rounded-xl border border-slate-200/90 shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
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
                      ? 'bg-primary hover:bg-primary/90 text-white cursor-pointer hover:shadow-md'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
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

        {/* TAB 3: SECURITY */}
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

            <RoleCapabilitiesCard role={role} />
          </div>
        )}
      </div>
    </div>
  );
}
