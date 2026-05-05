import { Router } from "express";
import { db } from "@workspace/db";
import { gratitudeEntries, stories, affirmations, lifeAreas } from "@workspace/db";
import { eq, sql, gte } from "drizzle-orm";

const router = Router();

router.get("/dashboard/summary", async (req, res) => {
  const [gratitudeCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(gratitudeEntries);

  const [storiesCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(stories);

  const [affirmationsCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(affirmations);

  const [lifeAreasCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(lifeAreas);

  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  const [entriesThisWeekGratitude] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(gratitudeEntries)
    .where(gte(gratitudeEntries.createdAt, oneWeekAgo));

  const [entriesThisWeekStories] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(stories)
    .where(gte(stories.createdAt, oneWeekAgo));

  const entriesThisWeek =
    (entriesThisWeekGratitude?.count ?? 0) + (entriesThisWeekStories?.count ?? 0);

  res.json({
    totalGratitudeEntries: gratitudeCount?.count ?? 0,
    totalStories: storiesCount?.count ?? 0,
    totalAffirmations: affirmationsCount?.count ?? 0,
    totalLifeAreas: lifeAreasCount?.count ?? 0,
    streakDays: Math.min(entriesThisWeek, 7),
    entriesThisWeek,
  });
});

router.get("/dashboard/daily-affirmation", async (req, res) => {
  const [row] = await db
    .select({
      id: affirmations.id,
      text: affirmations.text,
      lifeAreaId: affirmations.lifeAreaId,
      lifeAreaName: lifeAreas.name,
      source: affirmations.source,
      playCount: affirmations.playCount,
      createdAt: affirmations.createdAt,
    })
    .from(affirmations)
    .leftJoin(lifeAreas, eq(affirmations.lifeAreaId, lifeAreas.id))
    .orderBy(sql`RANDOM()`)
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "No affirmations found" });
    return;
  }
  res.json(row);
});

router.get("/dashboard/recent-entries", async (req, res) => {
  const recentGratitude = await db
    .select({
      id: gratitudeEntries.id,
      content: gratitudeEntries.content,
      lifeAreaId: gratitudeEntries.lifeAreaId,
      lifeAreaName: lifeAreas.name,
      source: gratitudeEntries.source,
      createdAt: gratitudeEntries.createdAt,
    })
    .from(gratitudeEntries)
    .leftJoin(lifeAreas, eq(gratitudeEntries.lifeAreaId, lifeAreas.id))
    .orderBy(sql`${gratitudeEntries.createdAt} DESC`)
    .limit(5);

  const recentStories = await db
    .select({
      id: stories.id,
      title: stories.title,
      content: stories.content,
      lifeAreaId: stories.lifeAreaId,
      lifeAreaName: lifeAreas.name,
      source: stories.source,
      createdAt: stories.createdAt,
    })
    .from(stories)
    .leftJoin(lifeAreas, eq(stories.lifeAreaId, lifeAreas.id))
    .orderBy(sql`${stories.createdAt} DESC`)
    .limit(5);

  res.json({
    gratitude: recentGratitude,
    stories: recentStories,
  });
});

export default router;
