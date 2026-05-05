import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

import { lifeAreas } from "./lifeAreas";

export const affirmations = pgTable("affirmations", {
  id: serial("id").primaryKey(),
  text: text("text").notNull(),
  lifeAreaId: integer("life_area_id").references(() => lifeAreas.id, { onDelete: "set null" }),
  source: text("source").notNull().default("ai"),
  playCount: integer("play_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertAffirmationSchema = createInsertSchema(affirmations).omit({ id: true, createdAt: true });
export type Affirmation = typeof affirmations.$inferSelect;
export type InsertAffirmation = z.infer<typeof insertAffirmationSchema>;
