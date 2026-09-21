'use client';

import { User, Mail, Lock, School, GraduationCap, BookOpen, FileText, Users, CheckCircle2, Info } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';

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
  setGradeLevel,
  schoolName,
  setSchoolName,
  subjectSpecialty,
  setSubjectSpecialty,
  bio,
  setBio,
  previewInitials,
  enrolledGroups = []
}: ProfileInfoFormProps) {
  const { t } = useLanguage();

  return (
    <>
      {/* Card 1: Account Details (Read-Only) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm" id="account-info-card">
        <div className="flex items-center gap-2.5 pb-4 mb-6 border-b border-slate-200">
          <div className="w-8 h-8 rounded-xl bg-slate-50 text-slate-500 flex items-center justify-center font-bold">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-black text-ink">{t('profile.accountInfoHeading')}</h2>
            <p className="text-xs text-slate-500">{t('profile.accountInfoSubtitle')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Email (Read-Only) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              {t('profile.emailLabel')}
            </label>
            <div className="relative">
              <input
                type="email"
                id="profile-email-input"
                value={email}
                disabled
                className="w-full px-3.5 py-2.5 bg-slate-50 text-slate-500 border border-slate-200 rounded-xl text-sm font-semibold cursor-not-allowed select-none pl-9"
              />
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <Lock className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-3.5" />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {t('profile.emailDesc')}
            </p>
          </div>

          {/* Account Role (Read-Only) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              {t('profile.systemRoleLabel')}
            </label>
            <div className="relative">
              <input
                type="text"
                id="profile-role-input"
                value={role.toUpperCase()}
                disabled
                className="w-full px-3.5 py-2.5 bg-slate-50 text-slate-500 border border-slate-200 rounded-xl text-sm font-semibold cursor-not-allowed select-none pl-9 capitalize"
              />
              <Lock className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-3.5" />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {t('profile.systemRoleDesc')}
            </p>
          </div>
        </div>
      </div>

      {/* Card 2: Personal Profile Details (Editable) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm" id="personal-info-card">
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
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                  placeholder={t('profile.usernamePlaceholder')}
                  maxLength={24}
                  pattern="^[a-zA-Z0-9_-]{3,24}$"
                  className="w-full px-3.5 py-2.5 bg-white text-ink border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-primary focus:border-primary transition-all pl-8 lowercase"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {t('profile.usernameDesc')}
              </p>
            </div>
          </div>

          {/* Role-Specific Fields: Student/User */}
          {role === 'user' && (
            <div className="space-y-5 pt-2 border-t border-slate-200" id="student-cohort-section">
              {/* Institutional Management Notice */}
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-amber-900 flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-100/90 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Lock className="w-4 h-4" />
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-amber-950 text-sm">
                      {t('profile.studentGroupHeading', undefined, 'Lớp học & Nhóm học tập')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900 font-bold text-[10px] uppercase tracking-wider">
                      {t('profile.studentGroupLockedBadge', undefined, 'Chỉ đọc')}
                    </span>
                  </div>
                  <p className="text-amber-800 leading-relaxed">
                    {t('profile.studentGroupLockedDesc', undefined, 'Khối lớp, Trường học và Nhóm học tập được chỉ định bởi Giáo viên hoặc Quản trị viên. Học viên không thể tự thay đổi để đảm bảo tính toàn vẹn của lớp học.')}
                  </p>
                </div>
              </div>

              {/* Enrolled Groups Display */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink mb-2">
                  {t('profile.assignedGroupsLabel', undefined, 'Nhóm / Lớp học Đang tham gia')}
                </label>
                {enrolledGroups && enrolledGroups.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {enrolledGroups.map((grp, idx) => (
                      <div
                        key={grp._id || grp.id || idx}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3 hover:border-slate-300 transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-ink text-sm">
                            <Users className="w-4 h-4 text-primary" />
                            <span>{grp.name}</span>
                          </div>
                          {(grp.schoolName || grp.gradeLevel) && (
                            <p className="text-xs text-slate-500 font-medium">
                              {[grp.schoolName, grp.gradeLevel].filter(Boolean).join(' • ')}
                            </p>
                          )}
                          {typeof grp.studentCount === 'number' && (
                            <p className="text-[11px] text-slate-500">
                              {t('profile.enrolledMembersCount', { count: grp.studentCount }, `${grp.studentCount} học sinh`)}
                            </p>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{t('profile.enrolledBadge', undefined, 'Đang tham gia')}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500 flex items-center gap-2">
                    <Info className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{t('profile.noAssignedGroups', undefined, 'Bạn chưa được phân bổ vào nhóm học tập nào. Vui lòng liên hệ giáo viên để được thêm vào lớp.')}</span>
                  </div>
                )}
              </div>

              {/* Locked School and Grade fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                {/* Grade Level (Read-Only) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label 
                      htmlFor="profile-grade-level-input"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500"
                    >
                      {t('profile.gradeLevelLabel')}
                    </label>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Locked
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      id="profile-grade-level-input"
                      value={gradeLevel || ''}
                      disabled
                      placeholder="--"
                      className="w-full px-3.5 py-2.5 bg-slate-50 text-slate-500 border border-slate-200 rounded-xl text-sm font-semibold cursor-not-allowed select-none pl-9 pr-9"
                    />
                    <GraduationCap className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <Lock className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-3.5" />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {t('profile.gradeLevelDesc')}
                  </p>
                </div>

                {/* School / Institution Name (Read-Only) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label 
                      htmlFor="profile-school-name-input"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500"
                    >
                      {t('profile.schoolNameLabel')}
                    </label>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Locked
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      id="profile-school-name-input"
                      value={schoolName || ''}
                      disabled
                      placeholder="--"
                      className="w-full px-3.5 py-2.5 bg-slate-50 text-slate-500 border border-slate-200 rounded-xl text-sm font-semibold cursor-not-allowed select-none pl-9 pr-9"
                    />
                    <School className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <Lock className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-3.5" />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {t('profile.schoolNameDesc')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Role-Specific Fields: Educator */}
          {role === 'educator' && (
            <div className="space-y-5 pt-2 border-t border-slate-200">
              {/* Subject Specialty */}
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
                <p className="text-[11px] text-slate-500 mt-1">
                  {t('profile.subjectSpecialtyDesc')}
                </p>
              </div>

              {/* Educator Bio */}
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
                <div className="flex justify-between items-center mt-1 text-[11px] text-slate-500">
                  <span>{t('profile.bioDesc')}</span>
                  <span>{bio.length}/500</span>
                </div>
              </div>
            </div>
          )}

          {/* Admin Bio / Notes */}
          {role === 'admin' && (
            <div className="pt-2 border-t border-slate-200">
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
              <div className="flex justify-between items-center mt-1 text-[11px] text-slate-500">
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
