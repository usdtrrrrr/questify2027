'use client';

import { User, Mail, Users, School } from 'lucide-react';
import { UserRoleBadge } from '@/components/UserRoleBadge';
import { isRealUserEmail } from '@/lib/utils/profile-helpers';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import type { EnrolledGroupInfo } from '@/components/profile/ProfileInfoForm';

interface ProfileHeroCardProps {
  previewInitials: string;
  displayName: string;
  username: string;
  email: string;
  role: string;
  schoolName?: string;
  gradeLevel?: string;
  enrolledGroups?: EnrolledGroupInfo[];
}

export function ProfileHeroCard({
  previewInitials,
  displayName,
  username,
  email,
  role,
  schoolName = '',
  enrolledGroups = []
}: ProfileHeroCardProps) {
  const { t } = useLanguage();

  const showEmail = isRealUserEmail(email, username);
  const classNames = enrolledGroups
    .map((g) => g.name?.trim())
    .filter((name): name is string => Boolean(name));
  const resolvedSchool =
    schoolName.trim() ||
    enrolledGroups.find((g) => g.schoolName?.trim())?.schoolName?.trim() ||
    '';

  const fallbackTitle =
    displayName ||
    username ||
    (showEmail && email ? email.split('@')[0] : t('profile.defaultUserName'));

  return (
    <div
      className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm mb-6 relative overflow-hidden"
      id="profile-hero-card"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 relative z-10">
        {/* Avatar Circle with Derived Initials */}
        <div className="relative group shrink-0">
          <div
            id="profile-avatar-circle"
            aria-label={t('profile.avatarCircle')}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-primary text-white flex items-center justify-center font-black text-2xl sm:text-3xl shadow-md ring-4 ring-primary/10"
          >
            {previewInitials}
          </div>
          <div className="absolute -bottom-1.5 -right-1.5 p-1 bg-white rounded-lg shadow-sm border border-slate-200/90">
            <User className="w-3.5 h-3.5 text-primary" />
          </div>
        </div>

        {/* User Identity: Name, Single Role Badge, @username, Real Email, Class & School Chips */}
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1
              className="text-2xl sm:text-3xl font-black text-ink tracking-tight truncate"
              id="profile-heading"
            >
              {fallbackTitle}
            </h1>
            <UserRoleBadge role={role} />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-600 font-medium">
            {username && (
              <span
                id="profile-hero-username"
                className="inline-flex items-center font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-lg"
              >
                @{username}
              </span>
            )}

            {showEmail && (
              <span
                id="profile-hero-email"
                className="inline-flex items-center gap-1.5 text-slate-500"
              >
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{email}</span>
              </span>
            )}

            {classNames.map((clsName) => (
              <span
                key={clsName}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200/80 text-xs font-semibold"
              >
                <Users className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>{clsName}</span>
              </span>
            ))}

            {resolvedSchool && (
              <span
                id="profile-hero-school-chip"
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200/80 text-xs font-semibold"
              >
                <School className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>{resolvedSchool}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
