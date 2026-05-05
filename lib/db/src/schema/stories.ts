import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

import { lifeAreas } from "./lifeAreas";

export const stories = pgTable("stories", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  lifeAreaId: integer("life_area_id").references(() => lifeAreas.id, { onDelete: "set null" }),
  source: text("source").notNull().default("text"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertStorySchema = createInsertSchema(stories).omit({ id: true, createdAt: true });
export type Story = typeof stories.$inferSelect;
export type InsertStory = z.infer<typeof insertStorySchema>;
