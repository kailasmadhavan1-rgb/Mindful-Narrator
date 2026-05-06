import { integer, pgTable, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const ritualSessions = pgTable("ritual_sessions", {
  id: serial("id").primaryKey(),
  durationSeconds: integer("duration_seconds").notNull(),
  affirmationsPlayed: integer("affirmations_played").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertRitualSessionSchema = createInsertSchema(ritualSessions).omit({ id: true, completedAt: true });
export type RitualSession = typeof ritualSessions.$inferSelect;
export type InsertRitualSession = z.infer<typeof insertRitualSessionSchema>;
