/**
 * Shared utility for evaluating test visibility, access codes, and enrollment permissions.
 */

export interface TestAccessInfo {
  isPublic: boolean;
  hasPasscode: boolean;
  passcode: string;
  allowedCount: number;
  isRestricted: boolean;
  label: 'Public' | 'Passcode' | 'Restricted';
}

export function getTestAccessInfo(test: {
  visibility?: string;
  accessControl?: string;
  isPublic?: boolean;
  accessCode?: string;
  accessCodes?: Array<{ code: string; name?: string; expiresAt?: Date | string | null }>;
  allowedUsers?: string[];
} | null | undefined): TestAccessInfo {
  if (!test) {
    return {
      isPublic: true,
      hasPasscode: false,
      passcode: '',
      allowedCount: 0,
      isRestricted: false,
      label: 'Public'
    };
  }

  const userCount = Array.isArray(test.allowedUsers) ? test.allowedUsers.length : 0;
  const rawCode =
    test.accessCode ||
    (Array.isArray(test.accessCodes) && test.accessCodes.length > 0 ? test.accessCodes[0]?.code : '');
  const cleanCode = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';

  const isExplicitPublic =
    test.visibility === 'public' || test.accessControl === 'public' || test.isPublic === true;
  const isPublic = isExplicitPublic || (!cleanCode && userCount === 0);
  const hasPasscode = Boolean(cleanCode);
  const isRestricted = !isPublic && !hasPasscode && userCount > 0;

  let label: 'Public' | 'Passcode' | 'Restricted' = 'Public';
  if (!isPublic) {
    label = hasPasscode ? 'Passcode' : 'Restricted';
  }

  return {
    isPublic,
    hasPasscode,
    passcode: cleanCode,
    allowedCount: userCount,
    isRestricted,
    label
  };
}
