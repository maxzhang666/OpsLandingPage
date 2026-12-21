import { getDb } from "./index";
import { settings } from "./schema";
import { DEFAULT_SETTINGS } from "../utils/settings-keys";
import { eq } from "drizzle-orm";

const db = getDb();

// Check if already seeded
const existing = db.select().from(settings).where(eq(settings.key, "siteTitle")).get();
if (existing) {
  console.log("DB already seeded, skipping.");
  process.exit(0);
}

const now = new Date();

// Seed settings defaults
for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
  db.insert(settings).values({ key, value, updatedAt: now }).run();
}

console.log("Seeded default settings.");
process.exit(0);
