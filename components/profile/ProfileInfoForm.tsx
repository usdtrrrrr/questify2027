'use client';

import { User, Mail, Lock, School, GraduationCap, BookOpen, FileText } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface ProfileInfoFormProps {
  email: string;
  role: string;
  displayName: string;
  setDisplayName: (val: string) => void;
  username: string;
  setUsername: (val: string) => void;
  gradeLevel: string;
  setGradeLevel: (val: string) => void;
  schoolName: string;
  setSchoolName: (val: string) => void;
  subjectSpecialty: string;
  setSubjectSpecialty: (val: string) => void;
  bio: string;
  setBio: (val: string) => void;
  previewInitials: string;
}

export function ProfileInfoForm({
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
  previewInitials
}: ProfileInfoFormProps) {
  const { t } = useLanguage();

  return (
    <>
      {/* Card 1: Account Details (Read-Only) */}
      <div className="bg-card rounded-3xl p-6 sm:p-8 border border-border shadow-sm" id="account-info-card">
        <div className="flex items-center gap-2.5 pb-4 mb-6 border-b border-border">
          <div className="w-8 h-8 rounded-xl bg-muted text-muted-foreground flex items-center justify-center font-bold">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-black text-foreground">{t('profile.accountInfoHeading')}</h2>
            <p className="text-xs text-muted-foreground">{t('profile.accountInfoSubtitle')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Email (Read-Only) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              {t('profile.emailLabel')}
            </label>
            <div className="relative">
              <input
                type="email"
                id="profile-email-input"
                value={email}
                disabled
                className="w-full px-3.5 py-2.5 bg-muted text-muted-foreground border border-border rounded-xl text-sm font-semibold cursor-not-allowed select-none pl-9"
              />
              <Mail className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
              <Lock className="w-3.5 h-3.5 text-muted-foreground absolute right-3 top-3.5" />
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {t('profile.emailDesc')}
            </p>
          </div>

          {/* Account Role (Read-Only) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              {t('profile.systemRoleLabel')}
            </label>
            <div className="relative">
              <input
                type="text"
                id="profile-role-input"
                value={role.toUpperCase()}
                disabled
                className="w-full px-3.5 py-2.5 bg-muted text-muted-foreground border border-border rounded-xl text-sm font-semibold cursor-not-allowed select-none pl-9 capitalize"
              />
              <Lock className="w-3.5 h-3.5 text-muted-foreground absolute right-3 top-3.5" />
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {t('profile.systemRoleDesc')}
            </p>
          </div>
        </div>
      </div>

      {/* Card 2: Personal Profile Details (Editable) */}
      <div className="bg-card rounded-3xl p-6 sm:p-8 border border-border shadow-sm" id="personal-info-card">
        <div className="flex items-center gap-2.5 pb-4 mb-6 border-b border-border">
          <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
            <User className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-black text-foreground">{t('profile.personalInfoHeading')}</h2>
            <p className="text-xs text-muted-foreground">{t('profile.personalInfoSubtitle')}</p>
          </div>
        </div>

        <div className="space-y-5">
          {/* Display Name & Username Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Display Name */}
            <div>
              <label 
                htmlFor="profile-display-name-input"
                className="block text-xs font-bold uppercase tracking-wider text-foreground mb-1.5"
              >
                {t('profile.displayNameLabel')}
              </label>
              <div className="relative">
                <input
                  type="text"
                  id="profile-display-name-input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t('profile.displayNamePlaceholder')}
                  maxLength={60}
                  className="w-full px-3.5 py-2.5 bg-background text-foreground border border-border rounded-xl text-sm font-medium focus:ring-2 focus:ring-primary focus:border-primary transition-all pl-9"
                />
                <User className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                {t('profile.displayNameDesc', { initials: previewInitials })}
              </p>
            </div>

            {/* Username */}
            <div>
              <label 
                htmlFor="profile-username-input"
                className="block text-xs font-bold uppercase tracking-wider text-foreground mb-1.5"
              >
                {t('profile.usernameLabel')}
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground font-bold text-sm">
                  @
                </span>
                <input
                  type="text"
                  id="profile-username-input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                  placeholder={t('profile.usernamePlaceholder')}
                  maxLength={24}
                  pattern="^[a-zA-Z0-9_-]{3,24}$"
                  className="w-full px-3.5 py-2.5 bg-background text-foreground border border-border rounded-xl text-sm font-medium focus:ring-2 focus:ring-primary focus:border-primary transition-all pl-8 lowercase"
                />
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                {t('profile.usernameDesc')}
              </p>
            </div>
          </div>

          {/* Role-Specific Fields: Student/User */}
          {role === 'user' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-border">
              {/* Grade Level */}
              <div>
                <label 
                  htmlFor="profile-grade-level-input"
                  className="block text-xs font-bold uppercase tracking-wider text-foreground mb-1.5"
                >
                  {t('profile.gradeLevelLabel')}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="profile-grade-level-input"
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(e.target.value)}
                    placeholder={t('profile.gradeLevelPlaceholder')}
                    maxLength={50}
                    className="w-full px-3.5 py-2.5 bg-background text-foreground border border-border rounded-xl text-sm font-medium focus:ring-2 focus:ring-primary focus:border-primary transition-all pl-9"
                  />
                  <GraduationCap className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {t('profile.gradeLevelDesc')}
                </p>
              </div>

              {/* School / Institution Name */}
              <div>
                <label 
                  htmlFor="profile-school-name-input"
                  className="block text-xs font-bold uppercase tracking-wider text-foreground mb-1.5"
                >
                  {t('profile.schoolNameLabel')}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="profile-school-name-input"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder={t('profile.schoolNamePlaceholder')}
                    maxLength={80}
                    className="w-full px-3.5 py-2.5 bg-background text-foreground border border-border rounded-xl text-sm font-medium focus:ring-2 focus:ring-primary focus:border-primary transition-all pl-9"
                  />
                  <School className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {t('profile.schoolNameDesc')}
                </p>
              </div>
            </div>
          )}

          {/* Role-Specific Fields: Educator */}
          {role === 'educator' && (
            <div className="space-y-5 pt-2 border-t border-border">
              {/* Subject Specialty */}
              <div>
                <label 
                  htmlFor="profile-subject-specialty-input"
                  className="block text-xs font-bold uppercase tracking-wider text-foreground mb-1.5"
                >
                  {t('profile.subjectSpecialtyLabel')}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="profile-subject-specialty-input"
                    value={subjectSpecialty}
                    onChange={(e) => setSubjectSpecialty(e.target.value)}
                    placeholder={t('profile.subjectSpecialtyPlaceholder')}
                    maxLength={100}
                    className="w-full px-3.5 py-2.5 bg-background text-foreground border border-border rounded-xl text-sm font-medium focus:ring-2 focus:ring-warning focus:border-warning transition-all pl-9"
                  />
                  <BookOpen className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {t('profile.subjectSpecialtyDesc')}
                </p>
              </div>

              {/* Educator Bio */}
              <div>
                <label 
                  htmlFor="profile-bio-input"
                  className="block text-xs font-bold uppercase tracking-wider text-foreground mb-1.5"
                >
                  {t('profile.educatorBioLabel')}
                </label>
                <div className="relative">
                  <textarea
                    id="profile-bio-input"
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder={t('profile.educatorBioPlaceholder')}
                    maxLength={500}
                    className="w-full px-3.5 py-2.5 bg-background text-foreground border border-border rounded-xl text-sm font-medium focus:ring-2 focus:ring-warning focus:border-warning transition-all pl-9"
                  />
                  <FileText className="w-4 h-4 text-muted-foreground absolute left-3 top-3.5" />
                </div>
                <div className="flex justify-between items-center mt-1 text-[11px] text-muted-foreground">
                  <span>{t('profile.bioDesc')}</span>
                  <span>{bio.length}/500</span>
                </div>
              </div>
            </div>
          )}

          {/* Admin Bio / Notes */}
          {role === 'admin' && (
            <div className="pt-2 border-t border-border">
              <label 
                htmlFor="profile-admin-bio-input"
                className="block text-xs font-bold uppercase tracking-wider text-foreground mb-1.5"
              >
                {t('profile.adminBioLabel')}
              </label>
              <div className="relative">
                <textarea
                  id="profile-admin-bio-input"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={t('profile.adminBioPlaceholder')}
                  maxLength={500}
                  className="w-full px-3.5 py-2.5 bg-background text-foreground border border-border rounded-xl text-sm font-medium focus:ring-2 focus:ring-accent focus:border-accent transition-all pl-9"
                />
                <FileText className="w-4 h-4 text-muted-foreground absolute left-3 top-3.5" />
              </div>
              <div className="flex justify-between items-center mt-1 text-[11px] text-muted-foreground">
                <span>{t('profile.adminBioPlaceholder')}</span>
                <span>{bio.length}/500</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
