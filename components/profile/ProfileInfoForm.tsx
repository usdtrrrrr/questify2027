'use client';

import { User, Mail, Lock, School, GraduationCap, BookOpen, FileText, Users } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { isRealUserEmail } from '@/lib/utils/profile-helpers';

export interface EnrolledGroupInfo {
  _id?: string;
  id?: string;
  name: string;
  schoolName?: string;
  gradeLevel?: string;
  studentCount?: number;
  description?: string;
}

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
  enrolledGroups?: EnrolledGroupInfo[];
}

export function ProfileInfoForm({
  email,
  role,
  displayName,
  setDisplayName,
  username,
  setUsername,
  gradeLevel,
  schoolName,
  subjectSpecialty,
  setSubjectSpecialty,
  bio,
  setBio,
  previewInitials,
  enrolledGroups = []
}: ProfileInfoFormProps) {
  const { t } = useLanguage();

  const showRealEmail = isRealUserEmail(email, username);

  const classList = enrolledGroups
    .map((g) => g.name?.trim())
    .filter((name): name is string => Boolean(name));

  const resolvedSchool =
    schoolName.trim() ||
    enrolledGroups.find((g) => g.schoolName?.trim())?.schoolName?.trim() ||
    '';

  const resolvedGrade =
    gradeLevel.trim() ||
    enrolledGroups.find((g) => g.gradeLevel?.trim())?.gradeLevel?.trim() ||
    '';

  return (
    <div
      className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm"
      id="personal-info-card"
    >
      <div className="flex items-center gap-2.5 pb-4 mb-6 border-b border-slate-200">
        <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
          <User className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-base font-black text-ink">{t('profile.personalInfoHeading')}</h2>
          <p className="text-xs text-slate-500">{t('profile.personalInfoSubtitle')}</p>
        </div>
      </div>

      <div className="space-y-5">
        {/* Display Name & Username Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Display Name */}
          <div>
            <label
              htmlFor="profile-display-name-input"
              className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5"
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
                className="w-full px-3.5 py-2.5 bg-white text-ink border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-primary focus:border-primary transition-all pl-9"
              />
              <User className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {t('profile.displayNameDesc', { initials: previewInitials })}
            </p>
          </div>

          {/* Username */}
          <div>
            <label
              htmlFor="profile-username-input"
              className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5"
            >
              {t('profile.usernameLabel')}
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500 font-bold text-sm">
                @
              </span>
              <input
                type="text"
                id="profile-username-input"
                value={username}
                onChange={(e) =>
                  setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))
                }
                placeholder={t('profile.usernamePlaceholder')}
                maxLength={24}
                pattern="^[a-zA-Z0-9_-]{3,24}$"
                className="w-full px-3.5 py-2.5 bg-white text-ink border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-primary focus:border-primary transition-all pl-8 lowercase"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">{t('profile.usernameDesc')}</p>
          </div>
        </div>

        {/* Real Email (Only shown when email is authentic, hidden for synthetic bulk student emails) */}
        {showRealEmail && (
          <div>
            <label
              htmlFor="profile-email-input"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              {t('profile.emailLabel')}
            </label>
            <div className="relative">
              <input
                type="email"
                id="profile-email-input"
                value={email}
                disabled
                className="w-full px-3.5 py-2.5 bg-slate-50 text-slate-500 border border-slate-200 rounded-xl text-sm font-semibold cursor-not-allowed select-none pl-9 pr-9"
              />
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3.5" />
            </div>
          </div>
        )}

        {/* Educator Specialty & Bio */}
        {role === 'educator' && (
          <div className="space-y-4 pt-3 border-t border-slate-200">
            <div>
              <label
                htmlFor="profile-subject-specialty-input"
                className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5"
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
                  className="w-full px-3.5 py-2.5 bg-white text-ink border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-warning focus:border-warning transition-all pl-9"
                />
                <BookOpen className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-bio-input"
                className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5"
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
                  className="w-full px-3.5 py-2.5 bg-white text-ink border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-warning focus:border-warning transition-all pl-9"
                />
                <FileText className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
              </div>
            </div>
          </div>
        )}

        {/* Admin Notes */}
        {role === 'admin' && (
          <div className="pt-3 border-t border-slate-200">
            <label
              htmlFor="profile-admin-bio-input"
              className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5"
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
                className="w-full px-3.5 py-2.5 bg-white text-ink border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-accent focus:border-accent transition-all pl-9"
              />
              <FileText className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
            </div>
          </div>
        )}

        {/* Read-Only Row: "Lớp / Trường / Khối" Chips + "Do nhà trường quản lý" */}
        <div
          className="pt-4 border-t border-slate-200/80"
          id="student-cohort-section"
        >
          <div className="flex flex-wrap items-center gap-2" id="profile-readonly-school-chips">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 border border-slate-200/80 text-xs font-semibold">
              <Users className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>
                {t('profile.classChipPrefix')}:{' '}
                <strong className="font-bold text-ink">
                  {classList.length > 0 ? classList.join(', ') : t('profile.noAssignedGroups')}
                </strong>
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 border border-slate-200/80 text-xs font-semibold">
              <School className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>
                {t('profile.schoolChipPrefix')}:{' '}
                <strong className="font-bold text-ink">
                  {resolvedSchool || t('profile.unassignedChipValue')}
                </strong>
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 border border-slate-200/80 text-xs font-semibold">
              <GraduationCap className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>
                {t('profile.gradeChipPrefix')}:{' '}
                <strong className="font-bold text-ink">
                  {resolvedGrade || t('profile.unassignedChipValue')}
                </strong>
              </span>
            </span>
          </div>

          <p className="text-xs text-slate-500 mt-2 flex items-center gap-1.5" id="managed-by-school-note">
            <Lock className="w-3 h-3 text-slate-400 shrink-0" />
            <span>{t('profile.managedBySchoolNotice')}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
