/**
 * Shared test evaluation helpers for creator roles, system tests, and admin ownership.
 */

export function isSystemOrAdminTest(test: {
  id?: string;
  createdBy?: string;
  creatorEmail?: string;
  createdByName?: string;
  createdByAdmin?: boolean;
} | null | undefined): boolean {
  if (!test) return false;

  const isCurriculumGm =
    Boolean(test.id && ['level1_gm_1', 'level1_gm_2', 'level2_gm_1', 'level2_gm_2'].includes(test.id));

  return (
    test.createdByAdmin === true ||
    test.createdByName === 'Admin' ||
    isCurriculumGm ||
    Boolean(test.creatorEmail?.toLowerCase().includes('admin')) ||
    Boolean(test.creatorEmail?.toLowerCase().includes('dollar')) ||
    Boolean(test.creatorEmail?.toLowerCase().includes('truong'))
  );
}
