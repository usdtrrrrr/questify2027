// lib/rolePermissions.ts — Shared role capability definitions and access permissions

export interface CapabilityItem {
  id: string;
  title: string;
  description: string;
  allowed: boolean;
}

export interface RolePermissionDefinition {
  role: 'user' | 'educator' | 'admin';
  title: string;
  badgeLabel: string;
  description: string;
  capabilities: CapabilityItem[];
}

export const ROLE_PERMISSIONS: Record<'user' | 'educator' | 'admin', RolePermissionDefinition> = {
  user: {
    role: 'user',
    title: 'Student Learner',
    badgeLabel: 'Learner Access',
    description: 'Standard access for taking interactive assessments, completing quests, and tracking personal learning progress.',
    capabilities: [
      {
        id: 'taking_quests',
        title: 'Taking Quests & Practice',
        description: 'Participate in practice runs and graded tests, view real-time feedback, track scores, and review attempt history.',
        allowed: true
      },
      {
        id: 'creating_publishing_tests',
        title: 'Creating & Publishing Tests',
        description: 'Author custom assessments, configure allowed modes (Train/Test), set time limits, and assign student access lists.',
        allowed: false
      },
      {
        id: 'question_bank_management',
        title: 'Question Bank Management',
        description: 'Create, edit, classify, and organize interactive questions in the central question bank.',
        allowed: false
      },
      {
        id: 'user_management',
        title: 'User & Role Management',
        description: 'Manage registered user accounts, assign educator or administrator roles, and audit platform security.',
        allowed: false
      }
    ]
  },
  educator: {
    role: 'educator',
    title: 'Educator',
    badgeLabel: 'Educator Access',
    description: 'Elevated educator access for creating assessments, publishing tests, assigning student rosters, and reviewing learner submissions.',
    capabilities: [
      {
        id: 'taking_quests',
        title: 'Taking Quests & Practice',
        description: 'Participate in practice runs and graded tests, view real-time feedback, track scores, and review attempt history.',
        allowed: true
      },
      {
        id: 'creating_publishing_tests',
        title: 'Creating & Publishing Tests',
        description: 'Author custom assessments, configure allowed modes (Train/Test), set time limits, and assign student access lists.',
        allowed: true
      },
      {
        id: 'question_bank_management',
        title: 'Question Bank Management',
        description: 'Create, edit, classify, and organize interactive questions in the central question bank.',
        allowed: false
      },
      {
        id: 'user_management',
        title: 'User & Role Management',
        description: 'Manage registered user accounts, assign educator or administrator roles, and audit platform security.',
        allowed: false
      }
    ]
  },
  admin: {
    role: 'admin',
    title: 'Administrator',
    badgeLabel: 'Full System Access',
    description: 'Complete administrative authority across the entire platform, including test authoring, question banks, and user permissions.',
    capabilities: [
      {
        id: 'taking_quests',
        title: 'Taking Quests & Practice',
        description: 'Participate in practice runs and graded tests, view real-time feedback, track scores, and review attempt history.',
        allowed: true
      },
      {
        id: 'creating_publishing_tests',
        title: 'Creating & Publishing Tests',
        description: 'Author, edit, audit, and publish assessments across all workspaces and manage global access restrictions.',
        allowed: true
      },
      {
        id: 'question_bank_management',
        title: 'Question Bank Management',
        description: 'Full administrative control to create, modify, categorize, and delete questions in the central question bank.',
        allowed: true
      },
      {
        id: 'user_management',
        title: 'User & Role Management',
        description: 'Manage registered user accounts, assign educator or administrator roles, and audit platform security.',
        allowed: true
      }
    ]
  }
};

export function getRolePermissions(role: string): RolePermissionDefinition {
  const normalized = (role?.toLowerCase() || 'user') as 'user' | 'educator' | 'admin';
  return ROLE_PERMISSIONS[normalized] || ROLE_PERMISSIONS.user;
}
