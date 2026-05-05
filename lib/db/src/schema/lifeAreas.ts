import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const lifeAreas = pgTable("life_areas", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  icon: text("icon").notNull(),
  color: text("color").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertLifeAreaSchema = createInsertSchema(lifeAreas).omit({ id: true, createdAt: true });
export type LifeArea = typeof lifeAreas.$inferSelect;
export type InsertLifeArea = z.infer<typeof insertLifeAreaSchema>;
