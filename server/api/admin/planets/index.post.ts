import { eq, asc } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../../../db";
import { planets, sectors } from "../../../db/schema";
import { requireAdmin } from "../_shared/require-admin";
import { planetToApi } from "../../../utils/planet";

const Body = z.object({
  id: z.string().min(1).max(64).regex(/^[a-z0-9][a-z0-9-]*$/).optional(),
  name: z.string().min(1).max(40),
  desc: z.string().max(160).default(""),
  url: z.string().url().or(z.literal("")).default(""),
  sectorId: z.string().min(1),
  icon: z.string().max(24).default("dot"),
  status: z.enum(["online", "maintenance"]).default("online"),
  sample: z.boolean().default(false),
  appearance: z.object({
    type: z.enum(["gas", "rocky"]).nullable().optional(),
    size: z.enum(["s", "m", "l"]).nullable().optional(),
    ring: z.boolean().nullable().optional(),
  }).optional(),
});

export default defineEventHandler(async (event) => {
  requireAdmin(event);
  const db = getDb();

  if (event.method === "GET") {
    const rows = await db.select().from(planets).orderBy(asc(planets.createdAt));
    return rows.map(planetToApi);
  }

  if (event.method === "POST") {
    const body = await readBody(event);
    const parsed = Body.safeParse(body);
    if (!parsed.success) {
      throw createError({ statusCode: 400, statusMessage: parsed.error.issues[0]?.message || "Invalid body" });
    }
    const { id: rawId, name, desc, url, sectorId, icon, status, sample, appearance } = parsed.data;
    const id = rawId || `${sectorId}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;
    // Check sector exists
    const sec = await db.select().from(sectors).where(eq(sectors.id, sectorId)).limit(1);
    if (!sec.length) {
      throw createError({ statusCode: 400, statusMessage: "星区不存在" });
    }
    const now = new Date();
    await db.insert(planets).values({
      id, name, desc, url, sectorId, icon, status, sample,
      appearanceType: appearance?.type ?? null,
      appearanceSize: appearance?.size ?? null,
      appearanceRing: appearance?.ring ?? null,
      createdAt: now, updatedAt: now,
    });
    return { ok: true };
  }

  throw createError({ statusCode: 405, statusMessage: "Method not allowed" });
});
