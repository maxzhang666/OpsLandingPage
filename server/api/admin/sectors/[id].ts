import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../../../db";
import { sectors, planets } from "../../../db/schema";
import { requireAdmin } from "../_shared/require-admin";

const UpdateBody = z.object({
  name: z.string().min(1).max(20).optional(),
  en: z.string().max(24).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  ord: z.number().int().optional(),
});

export default defineEventHandler(async (event) => {
  requireAdmin(event);
  const db = getDb();
  const id = getRouterParam(event, "id");
  if (!id) throw createError({ statusCode: 400, statusMessage: "Missing id" });
  const method = event.method;

  const existing = await db.select().from(sectors).where(eq(sectors.id, id)).limit(1);
  if (!existing.length) throw createError({ statusCode: 404, statusMessage: "Not found" });

  if (method === "GET") {
    return existing[0];
  }

  if (method === "PUT" || method === "PATCH") {
    const body = await readBody(event);
    const parsed = UpdateBody.safeParse(body);
    if (!parsed.success) {
      throw createError({ statusCode: 400, statusMessage: parsed.error.issues[0]?.message || "Invalid body" });
    }
    await db
      .update(sectors)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(sectors.id, id));
    return { ok: true };
  }

  if (method === "DELETE") {
    const planetCount = await db.select().from(planets).where(eq(planets.sectorId, id));
    if (planetCount.length > 0) {
      throw createError({ statusCode: 409, statusMessage: `该星区下还有 ${planetCount.length} 颗星球，请先移除或改归其他星区` });
    }
    await db.delete(sectors).where(eq(sectors.id, id));
    return { ok: true };
  }

  throw createError({ statusCode: 405, statusMessage: "Method not allowed" });
});
