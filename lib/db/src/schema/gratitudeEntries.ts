import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

import { lifeAreas } from "./lifeAreas";

export const gratitudeEntries = pgTable("gratitude_entries", {
  id: serial("id").primaryKey(),
  content: text("content").notNull(),
  lifeAreaId: integer("life_area_id").references(() => lifeAreas.id, { onDelete: "set null" }),
  source: text("source").notNull().default("text"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertGratitudeEntrySchema = createInsertSchema(gratitudeEntries).omit({ id: true, createdAt: true });
export type GratitudeEntry = typeof gratitudeEntries.$inferSelect;
export type InsertGratitudeEntry = z.infer<typeof insertGratitudeEntrySchema>;
