import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

export const sectors = sqliteTable("sectors", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  en: text("en").notNull().default(""),
  color: text("color").notNull(),
  ord: integer("ord").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const planets = sqliteTable("planets", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  desc: text("desc").notNull().default(""),
  url: text("url").notNull().default(""),
  sectorId: text("sector_id").notNull().references(() => sectors.id, { onDelete: "set null" }),
  icon: text("icon").notNull().default("dot"),
  status: text("status", { enum: ["online", "maintenance"] }).notNull().default("online"),
  sample: integer("sample", { mode: "boolean" }).notNull().default(false),
  appearanceType: text("appearance_type", { enum: ["gas", "rocky"] }),
  appearanceSize: text("appearance_size", { enum: ["s", "m", "l"] }),
  appearanceRing: integer("appearance_ring", { mode: "boolean" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
}, (t) => [
  index("planets_sector_idx").on(t.sectorId),
]);

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull().default(""),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
