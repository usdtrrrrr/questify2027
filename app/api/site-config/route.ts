import { NextResponse } from 'next/server';
import { settingsRepo } from '@/lib/repository/settings-repository';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = await settingsRepo.getSettings();
    // Return public fields safe for all clients
    return NextResponse.json({
      siteName: settings.siteName,
      siteTagline: settings.siteTagline,
      supportEmail: settings.supportEmail,
      footerText: settings.footerText,
      maintenanceMode: settings.maintenanceMode,
      maintenanceTitle: settings.maintenanceTitle,
      maintenanceMessage: settings.maintenanceMessage,
      maintenanceAllowedRoles: settings.maintenanceAllowedRoles,
      maintenanceEstimatedEndTime: settings.maintenanceEstimatedEndTime,
      allowRegistration: settings.allowRegistration,
      allowGuestPractice: settings.allowGuestPractice,
      announcement: settings.announcement,
      defaultPassingThreshold: settings.defaultPassingThreshold,
      defaultDurationMinutes: settings.defaultDurationMinutes
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch site configuration' }, { status: 500 });
  }
}
