import { connectToDatabase } from './db';
import { SiteSettings, DEFAULT_SITE_SETTINGS } from '@/lib/types/settings';

export type { SiteSettings };
export { DEFAULT_SITE_SETTINGS };

export class MongoSettingsRepository {
  async getSettings(): Promise<SiteSettings> {
    try {
      const { db } = await connectToDatabase();
      const doc = await db.collection('site_settings').findOne({ _id: 'global_site_settings' as any });
      if (!doc) {
        return { ...DEFAULT_SITE_SETTINGS };
      }
      return {
        ...DEFAULT_SITE_SETTINGS,
        ...doc,
        _id: 'global_site_settings',
        announcement: {
          ...DEFAULT_SITE_SETTINGS.announcement,
          ...(doc.announcement || {})
        },
        maintenanceAllowedRoles: doc.maintenanceAllowedRoles || DEFAULT_SITE_SETTINGS.maintenanceAllowedRoles
      };
    } catch (e) {
      console.error('Error fetching site settings, falling back to defaults:', e);
      return { ...DEFAULT_SITE_SETTINGS };
    }
  }

  async updateSettings(updates: Partial<SiteSettings>, updatedByEmail?: string): Promise<SiteSettings> {
    const { db } = await connectToDatabase();
    const current = await this.getSettings();

    const sanitizedUpdates: Partial<SiteSettings> = {
      ...updates,
      updatedAt: new Date(),
      updatedBy: updatedByEmail || current.updatedBy || 'admin'
    };

    delete (sanitizedUpdates as any)._id;

    if (updates.announcement) {
      sanitizedUpdates.announcement = {
        ...current.announcement,
        ...updates.announcement
      };
    }

    await db.collection('site_settings').updateOne(
      { _id: 'global_site_settings' as any },
      { $set: sanitizedUpdates },
      { upsert: true }
    );

    return this.getSettings();
  }
}

export const settingsRepo = new MongoSettingsRepository();
