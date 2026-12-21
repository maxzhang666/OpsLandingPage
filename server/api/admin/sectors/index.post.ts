import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../../../db";
import { sectors } from "../../../db/schema";
import { requireAdmin } from "../_shared/require-admin";

const Body = z.object({
  id: z.string().min(1).max(40).regex(/^[a-z0-9][a-z0-9-]*$/, "id 只能包含小写字母、数字和连字符"),
  name: z.string().min(1).max(20),
  en: z.string().max(24).default(""),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#2EF2C9"),
  ord: z.number().int().default(0),
});

export default defineEventHandler(async (event) => {
  requireAdmin(event);
  const db = getDb();
  const body = await readBody(event);
  const parsed = Body.safeParse(body);
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: parsed.error.issues[0]?.message || "Invalid body" });
  }
  const { id, name, en, color, ord } = parsed.data;
  const existing = await db.select().from(sectors).where(eq(sectors.id, id)).limit(1);
  if (existing.length) {
    throw createError({ statusCode: 409, statusMessage: "ID 已存在" });
  }
  const now = new Date();
  await db.insert(sectors).values({ id, name, en, color, ord, createdAt: now, updatedAt: now });
  return { ok: true };
});
