export interface SiteSettings {
  _id?: string;
  // General & Branding
  siteName: string;
  siteTagline: string;
  supportEmail: string;
  footerText: string;

  // Maintenance Controls
  maintenanceMode: boolean;
  maintenanceTitle: string;
  maintenanceMessage: string;
  maintenanceAllowedRoles: ('admin' | 'educator')[];
  maintenanceEstimatedEndTime?: string;

  // User Registration & Access
  allowRegistration: boolean;
  defaultUserRole: 'user' | 'educator';
  allowedEmailDomains: string;
  allowGuestPractice: boolean;

  // Global Announcement
  announcement: {
    enabled: boolean;
    title: string;
    message: string;
    type: 'info' | 'warning' | 'alert' | 'success';
    dismissible: boolean;
    linkUrl?: string;
    linkLabel?: string;
  };

  // Assessment Engine Defaults
  defaultPassingThreshold: number;
  defaultDurationMinutes: number;
  attemptsRetentionDays: number;

  updatedAt?: string | Date;
  updatedBy?: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  _id: 'global_site_settings',
  siteName: 'Questify',
  siteTagline: 'Digital Skills Assessment & Interactive Testing Engine',
  supportEmail: 'support@questify.edu',
  footerText: '© 2026 Questify Assessment Systems. All rights reserved.',

  maintenanceMode: false,
  maintenanceTitle: 'System Under Scheduled Maintenance',
  maintenanceMessage:
    'Questify is currently undergoing routine maintenance and database optimization to ensure peak test performance. Public access is temporarily paused.',
  maintenanceAllowedRoles: ['admin'],
  maintenanceEstimatedEndTime: '',

  allowRegistration: true,
  defaultUserRole: 'user',
  allowedEmailDomains: '',
  allowGuestPractice: true,

  announcement: {
    enabled: false,
    title: 'Platform Update',
    message: '',
    type: 'info',
    dismissible: true,
    linkUrl: '',
    linkLabel: ''
  },

  defaultPassingThreshold: 70,
  defaultDurationMinutes: 30,
  attemptsRetentionDays: 90
};
