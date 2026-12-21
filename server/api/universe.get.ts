import { asc } from "drizzle-orm";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { getDb } from "../db";
import { sectors, planets } from "../db/schema";
import { getSettings } from "../utils/settings";

const STATIC_DATA = resolve(process.cwd(), "data", "universe.json");

function readStaticData(): unknown | null {
  if (process.env.NUXT_STATIC_DATA !== "1" || !existsSync(STATIC_DATA)) return null;
  return JSON.parse(readFileSync(STATIC_DATA, "utf8"));
}

export default defineEventHandler(async () => {
  const staticData = readStaticData();
  if (staticData) return staticData;

  const db = getDb();
  const [sectorRows, planetRows, siteSettings] = await Promise.all([
    db.select().from(sectors).orderBy(asc(sectors.ord), asc(sectors.createdAt)),
    db.select().from(planets),
    getSettings(),
  ]);

  return {
    version: 1,
    sectors: sectorRows.map((s) => ({
      id: s.id,
      name: s.name,
      en: s.en,
      color: s.color,
      order: s.ord,
    })),
    planets: planetRows.map((p) => ({
      id: p.id,
      name: p.name,
      desc: p.desc,
      url: p.url,
      sectorId: p.sectorId,
      icon: p.icon,
      status: p.status,
      sample: p.sample,
      appearance:
        p.appearanceType || p.appearanceSize || p.appearanceRing !== null
          ? {
              type: p.appearanceType ?? null,
              size: p.appearanceSize ?? null,
              ring: p.appearanceRing ?? null,
            }
          : null,
    })),
    settings: {
      siteTitle: siteSettings.siteTitle,
      siteDescription: siteSettings.siteDescription,
      brandName: siteSettings.brandName,
      contactEmail: siteSettings.contactEmail,
      heroTitle: siteSettings.heroTitle,
      heroSub: siteSettings.heroSub,
      ctaTitle: siteSettings.ctaTitle,
      ctaDesc: siteSettings.ctaDesc,
      ctaEmailSubject: siteSettings.ctaEmailSubject,
      footerText: siteSettings.footerText,
    },
  };
});
