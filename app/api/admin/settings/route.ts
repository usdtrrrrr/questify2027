import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import { repository } from '@/lib/repository';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireAuth(['admin'], req as any);
  if ('error' in auth) return auth.error;

  try {
    const settings = await repository.getSiteSettings();
    return NextResponse.json(settings);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const auth = await requireAuth(['admin'], req as any);
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();

    // Sanitize and validate critical fields
    const updates: any = {};

    if (typeof body.siteName === 'string') updates.siteName = body.siteName.trim() || 'Questify';
    if (typeof body.siteTagline === 'string') updates.siteTagline = body.siteTagline.trim();
    if (typeof body.supportEmail === 'string') updates.supportEmail = body.supportEmail.trim();
    if (typeof body.footerText === 'string') updates.footerText = body.footerText.trim();

    if (typeof body.maintenanceMode === 'boolean') updates.maintenanceMode = body.maintenanceMode;
    if (typeof body.maintenanceTitle === 'string') updates.maintenanceTitle = body.maintenanceTitle.trim();
    if (typeof body.maintenanceMessage === 'string') updates.maintenanceMessage = body.maintenanceMessage.trim();
    if (Array.isArray(body.maintenanceAllowedRoles)) {
      updates.maintenanceAllowedRoles = body.maintenanceAllowedRoles.filter((r: string) => ['admin', 'educator'].includes(r));
    }
    if (typeof body.maintenanceEstimatedEndTime === 'string') {
      updates.maintenanceEstimatedEndTime = body.maintenanceEstimatedEndTime;
    }

    if (typeof body.allowRegistration === 'boolean') updates.allowRegistration = body.allowRegistration;
    if (typeof body.defaultUserRole === 'string' && ['user', 'educator'].includes(body.defaultUserRole)) {
      updates.defaultUserRole = body.defaultUserRole;
    }
    if (typeof body.allowedEmailDomains === 'string') updates.allowedEmailDomains = body.allowedEmailDomains.trim();
    if (typeof body.allowGuestPractice === 'boolean') updates.allowGuestPractice = body.allowGuestPractice;

    if (body.announcement && typeof body.announcement === 'object') {
      updates.announcement = {
        enabled: Boolean(body.announcement.enabled),
        title: typeof body.announcement.title === 'string' ? body.announcement.title.trim() : 'Platform Notice',
        message: typeof body.announcement.message === 'string' ? body.announcement.message.trim() : '',
        type: ['info', 'warning', 'alert', 'success'].includes(body.announcement.type) ? body.announcement.type : 'info',
        dismissible: body.announcement.dismissible !== false,
        linkUrl: typeof body.announcement.linkUrl === 'string' ? body.announcement.linkUrl.trim() : '',
        linkLabel: typeof body.announcement.linkLabel === 'string' ? body.announcement.linkLabel.trim() : ''
      };
    }

    if (typeof body.defaultPassingThreshold === 'number') {
      updates.defaultPassingThreshold = Math.min(100, Math.max(0, body.defaultPassingThreshold));
    }
    if (typeof body.defaultDurationMinutes === 'number') {
      updates.defaultDurationMinutes = Math.max(1, body.defaultDurationMinutes);
    }

    const updatedSettings = await repository.updateSiteSettings(updates, auth.user?.email || 'admin');
    return NextResponse.json({ success: true, settings: updatedSettings });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update settings' }, { status: 500 });
  }
}
