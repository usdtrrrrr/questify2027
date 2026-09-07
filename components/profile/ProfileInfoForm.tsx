'use client';

import { User, Mail, Lock, School, GraduationCap, BookOpen, FileText } from 'lucide-react';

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
  return (
    <>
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
              <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3.5" />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Role assignments and elevated privileges are administered centrally.
            </p>
          </div>
        </div>
      </div>

      {/* Card 2: Personal Profile Details (Editable) */}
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
    </>
  );
}
