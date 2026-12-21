import { asc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { sectors } from "../../../db/schema";
import { requireAdmin } from "../_shared/require-admin";

export default defineEventHandler((event) => {
  requireAdmin(event);
  const db = getDb();
  return db.select().from(sectors).orderBy(asc(sectors.ord), asc(sectors.createdAt));
});
