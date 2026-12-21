import { getDb } from "../db";
import { settings } from "../db/schema";
import { DEFAULT_SETTINGS, type SettingsKey } from "./settings-keys";

export type SiteSettings = Record<SettingsKey, string>;

export async function getSettings(): Promise<SiteSettings> {
  const db = getDb();
  const rows = await db.select().from(settings);
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const out = {} as SiteSettings;
  for (const key of Object.keys(DEFAULT_SETTINGS) as SettingsKey[]) {
    out[key] = map.get(key) ?? DEFAULT_SETTINGS[key];
  }
  return out;
}

export async function setSetting(key: SettingsKey, value: string) {
  const db = getDb();
  await db
    .insert(settings)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value, updatedAt: new Date() },
    });
}

export async function setSettings(patch: Partial<SiteSettings>) {
  const db = getDb();
  const now = new Date();
  for (const [key, value] of Object.entries(patch) as [SettingsKey, string][]) {
    await db
      .insert(settings)
      .values({ key, value, updatedAt: now })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value, updatedAt: now },
      });
  }
}
