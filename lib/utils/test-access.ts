// lib/utils/test-access.ts — Shared utility for evaluating test visibility, access codes, and enrollment permissions
export interface TestAccessInfo {
  isPublic: boolean;
  hasPasscode: boolean;
  passcode: string;
  allowedCount: number;
  allowedGroupCount: number;
  isRestricted: boolean;
  hasConflictWarning: boolean;
  label: 'Public' | 'Passcode' | 'Restricted';
}

export function getTestAccessInfo(test: {
  visibility?: string;
  accessControl?: string;
  isPublic?: boolean;
  accessCode?: string;
  accessCodes?: Array<{ code: string; name?: string; expiresAt?: Date | string | null }>;
  allowedUsers?: string[];
  allowedGroups?: string[];
  allowedGroupIds?: string[];
  groups?: string[];
} | null | undefined): TestAccessInfo {
  if (!test) {
    return {
      isPublic: true,
      hasPasscode: false,
      passcode: '',
      allowedCount: 0,
      allowedGroupCount: 0,
      isRestricted: false,
      hasConflictWarning: false,
      label: 'Public'
    };
  }

  const userCount = Array.isArray(test.allowedUsers) ? test.allowedUsers.length : 0;
  const groupIds = [
    ...(Array.isArray(test.allowedGroupIds) ? test.allowedGroupIds : []),
    ...(Array.isArray(test.allowedGroups) ? test.allowedGroups : []),
    ...(Array.isArray(test.groups) ? test.groups : [])
  ].map(g => String(g).trim()).filter(Boolean);
  const groupCount = new Set(groupIds).size;
  const hasUserOrGroupRestrictions = userCount > 0 || groupCount > 0;

  const rawCode =
    test.accessCode ||
    (Array.isArray(test.accessCodes) && test.accessCodes.length > 0 ? test.accessCodes[0]?.code : '');
  const cleanCode = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';

  const isExplicitPublic =
    test.visibility === 'public' || test.accessControl === 'public' || test.isPublic === true;

  // If allowedUsers or allowedGroupIds is non-empty, public flag is ignored
  const isPublic = !hasUserOrGroupRestrictions && (isExplicitPublic || !cleanCode);
  const hasPasscode = Boolean(cleanCode);
  const isRestricted = !isPublic && !hasPasscode && hasUserOrGroupRestrictions;
  const hasConflictWarning = isExplicitPublic && hasUserOrGroupRestrictions;

  let label: 'Public' | 'Passcode' | 'Restricted' = 'Public';
  if (!isPublic) {
    label = hasPasscode ? 'Passcode' : 'Restricted';
  }

  return {
    isPublic,
    hasPasscode,
    passcode: cleanCode,
    allowedCount: userCount,
    allowedGroupCount: groupCount,
    isRestricted,
    hasConflictWarning,
    label
  };
}
