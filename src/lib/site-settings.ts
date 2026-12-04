import "server-only";
import { cache } from "react";
import { prisma } from "./prisma";
import { DEFAULT_SETTINGS, normalizeSettings, type SiteSettings } from "./site-settings-schema";

export const SITE_SETTINGS_ID = "site";

/** Load the live site settings (once per request). Falls back to defaults if the DB is unavailable. */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { id: SITE_SETTINGS_ID } });
    if (!row) return DEFAULT_SETTINGS;
    return normalizeSettings(JSON.parse(row.dataJson));
  } catch {
    return DEFAULT_SETTINGS;
  }
});

export async function saveSiteSettings(settings: SiteSettings, userId: string): Promise<void> {
  const dataJson = JSON.stringify(settings);
  await prisma.siteSetting.upsert({
    where: { id: SITE_SETTINGS_ID },
    create: { id: SITE_SETTINGS_ID, dataJson, updatedById: userId },
    update: { dataJson, updatedById: userId },
  });
}
