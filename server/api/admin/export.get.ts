import { asc } from "drizzle-orm";
import { getDb } from "../../db";
import { sectors, planets } from "../../db/schema";
import { getSettings } from "../../utils/settings";
import { requireAdmin } from "./_shared/require-admin";

export default defineEventHandler(async (event) => {
  requireAdmin(event);

  const db = getDb();
  const [sectorRows, planetRows, siteSettings] = await Promise.all([
    db.select().from(sectors).orderBy(asc(sectors.ord), asc(sectors.createdAt)),
    db.select().from(planets),
    getSettings(),
  ]);

  const payload = {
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

  setResponseHeader(event, "Content-Disposition", 'attachment; filename="universe.json"');
  setResponseHeader(event, "Content-Type", "application/json");

  return payload;
});
