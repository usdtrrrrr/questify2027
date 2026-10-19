// lib/utils/profile-helpers.ts — Shared helpers for role i18n, synthetic email detection, and student credential type check

export type AccountCredentialType = 'login-code' | 'password';

/**
 * Single source of truth for translating user role labels across the app.
 * vi: Học sinh / Giáo viên / Quản trị viên
 * en: Student / Teacher / Admin
 */
export function getRoleI18nLabel(
  role: string | null | undefined,
  t: (key: string) => string
): string {
  const normalized = (role || 'user').toLowerCase().trim();
  if (normalized === 'admin') {
    return t('profile.roleAdmin');
  }
  if (normalized === 'educator' || normalized === 'teacher') {
    return t('profile.roleTeacher');
  }
  return t('profile.roleStudent');
}

/**
 * Detects synthetic/placeholder emails generated for bulk-created student accounts
 * (e.g. "${username}@school.edu", "@student.local", "@questify.local", "@example.com").
 */
export function isSyntheticStudentEmail(
  email?: string | null,
  username?: string | null
): boolean {
  if (!email || typeof email !== 'string') return true;
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) return true;

  const [localPart, domain] = cleanEmail.split('@');
  if (!localPart || !domain) return true;

  const syntheticDomains = new Set([
    'school.edu',
    'student.local',
    'questify.local',
    'localhost',
    'local',
    'example.com',
    'example.edu'
  ]);

  if (syntheticDomains.has(domain) || domain.endsWith('.local')) {
    return true;
  }

  const cleanUsername = (username || '').trim().toLowerCase().replace(/^@/, '');
  if (cleanUsername && cleanEmail === `${cleanUsername}@school.edu`) {
    return true;
  }

  return false;
}

export function isRealUserEmail(
  email?: string | null,
  username?: string | null
): boolean {
  return !isSyntheticStudentEmail(email, username);
}

/**
 * Determines whether the authenticated user signs in with a 6-character student
 * login code ('login-code') or a standard password ('password').
 */
export function resolveAccountCredentialType(params: {
  role?: string | null;
  sessionAuthType?: string | null;
  email?: string | null;
  username?: string | null;
  hasLoginCode?: boolean;
  hasPassword?: boolean;
}): AccountCredentialType {
  const normalizedRole = (params.role || 'user').toLowerCase().trim();

  // Educators and Admins always authenticate with a password
  if (normalizedRole === 'admin' || normalizedRole === 'educator') {
    return 'password';
  }

  // 1. Explicit active session authentication method from NextAuth
  if (params.sessionAuthType === 'student-code' || params.sessionAuthType === 'pin') {
    return 'login-code';
  }
  if (params.sessionAuthType === 'password') {
    return 'password';
  }

  // 2. Account has loginCodeHash/pinHash without a passwordHash
  if (params.hasLoginCode && !params.hasPassword) {
    return 'login-code';
  }

  // 3. Bulk-created school student account (synthetic @school.edu email + loginCodeHash)
  if (params.hasLoginCode && isSyntheticStudentEmail(params.email, params.username)) {
    return 'login-code';
  }

  return 'password';
}
