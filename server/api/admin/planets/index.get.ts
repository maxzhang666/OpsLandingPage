import { asc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { planets } from "../../../db/schema";
import { requireAdmin } from "../_shared/require-admin";
import { planetToApi } from "../../../utils/planet";

export default defineEventHandler(async (event) => {
  requireAdmin(event);
  const db = getDb();
  const sectorId = getQuery(event).sectorId;
  const rows = typeof sectorId === "string" && sectorId
    ? await db.select().from(planets).where(eq(planets.sectorId, sectorId)).orderBy(asc(planets.createdAt))
    : await db.select().from(planets).orderBy(asc(planets.createdAt));
  return rows.map(planetToApi);
});
