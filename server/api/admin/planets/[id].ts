import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../../../db";
import { planets, sectors } from "../../../db/schema";
import { requireAdmin } from "../_shared/require-admin";
import { planetToApi } from "../../../utils/planet";

const UpdateBody = z.object({
  name: z.string().min(1).max(40).optional(),
  desc: z.string().max(160).optional(),
  url: z.string().max(2048).optional(),
  sectorId: z.string().min(1).optional(),
  icon: z.enum(["doc","book","code","mic","check","pulse","chart","file","arrow","dot"]).optional(),
  status: z.enum(["online","maintenance"]).optional(),
  sample: z.boolean().optional(),
  appearance: z.object({
    type: z.enum(["gas","rocky"]).nullable().optional(),
    size: z.enum(["s","m","l"]).nullable().optional(),
    ring: z.boolean().nullable().optional(),
  }).optional(),
});

export default defineEventHandler(async (event) => {
  requireAdmin(event);
  const db = getDb();
  const id = getRouterParam(event, "id");
  if (!id) throw createError({ statusCode: 400, statusMessage: "Missing id" });
  const method = event.method;

  const existing = await db.select().from(planets).where(eq(planets.id, id)).limit(1);
  if (!existing.length) throw createError({ statusCode: 404, statusMessage: "Not found" });

  if (method === "GET") return planetToApi(existing[0]!);

  if (method === "PUT" || method === "PATCH") {
    const body = await readBody(event);
    const parsed = UpdateBody.safeParse(body);
    if (!parsed.success) {
      throw createError({ statusCode: 400, statusMessage: parsed.error.issues[0]?.message || "Invalid body" });
    }
    const d = parsed.data;
    if (d.sectorId) {
      const sec = await db.select().from(sectors).where(eq(sectors.id, d.sectorId)).limit(1);
      if (!sec.length) throw createError({ statusCode: 400, statusMessage: "星区不存在" });
    }
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (d.name !== undefined) updates.name = d.name;
    if (d.desc !== undefined) updates.desc = d.desc;
    if (d.url !== undefined) updates.url = d.url;
    if (d.sectorId !== undefined) updates.sectorId = d.sectorId;
    if (d.icon !== undefined) updates.icon = d.icon;
    if (d.status !== undefined) updates.status = d.status;
    if (d.sample !== undefined) updates.sample = d.sample;
    if (d.appearance) {
      if (d.appearance.type !== undefined) updates.appearanceType = d.appearance.type;
      if (d.appearance.size !== undefined) updates.appearanceSize = d.appearance.size;
      if (d.appearance.ring !== undefined) updates.appearanceRing = d.appearance.ring;
    }
    await db.update(planets).set(updates).where(eq(planets.id, id));
    return { ok: true };
  }

  if (method === "DELETE") {
    await db.delete(planets).where(eq(planets.id, id));
    return { ok: true };
  }

  throw createError({ statusCode: 405, statusMessage: "Method not allowed" });
});
