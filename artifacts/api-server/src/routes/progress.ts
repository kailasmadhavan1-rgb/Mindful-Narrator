import { Router } from "express";
import { db } from "@workspace/db";
import { gratitudeEntries, stories, affirmations, ritualSessions } from "@workspace/db";
import { desc, sql, sum } from "drizzle-orm";

const router = Router();

/* ── POST /api/progress/sessions ── record a completed ritual session ── */
router.post("/progress/sessions", async (req, res) => {
  const { durationSeconds, affirmationsPlayed } = req.body as {
    durationSeconds: number;
    affirmationsPlayed: number;
  };
  if (typeof durationSeconds !== "number" || typeof affirmationsPlayed !== "number") {
    res.status(400).json({ error: "durationSeconds and affirmationsPlayed required" });
    return;
  }
  const [session] = await db
    .insert(ritualSessions)
    .values({ durationSeconds, affirmationsPlayed })
    .returning();
  res.json(session);
});

/* ── GET /api/progress/overview ─────────────────────────────────────── */
router.get("/progress/overview", async (req, res) => {
  /* --- totals --- */
  const [[gratitudeCount], [storiesCount], [affirmationsResult], [sessionsResult]] =
    await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(gratitudeEntries),
      db.select({ count: sql<number>`count(*)::int` }).from(stories),
      db.select({
        count: sql<number>`count(*)::int`,
        totalPlays: sql<number>`coalesce(sum(play_count),0)::int`,
      }).from(affirmations),
      db.select({
        count: sql<number>`count(*)::int`,
        totalSeconds: sql<number>`coalesce(sum(duration_seconds),0)::int`,
        totalAffirmations: sql<number>`coalesce(sum(affirmations_played),0)::int`,
      }).from(ritualSessions),
    ]);

  /* --- activity per day (last 30 days) --- */
  const since30 = new Date();
  since30.setDate(since30.getDate() - 30);

  const [gratActivity, storiesActivity, sessionActivity] = await Promise.all([
    db.execute<{ date: string; count: number }>(sql`
      SELECT DATE(created_at AT TIME ZONE 'UTC')::text AS date, COUNT(*)::int AS count
      FROM gratitude_entries WHERE created_at >= ${since30}
      GROUP BY date ORDER BY date
    `),
    db.execute<{ date: string; count: number }>(sql`
      SELECT DATE(created_at AT TIME ZONE 'UTC')::text AS date, COUNT(*)::int AS count
      FROM stories WHERE created_at >= ${since30}
      GROUP BY date ORDER BY date
    `),
    db.execute<{ date: string; count: number }>(sql`
      SELECT DATE(completed_at AT TIME ZONE 'UTC')::text AS date, COUNT(*)::int AS count
      FROM ritual_sessions WHERE completed_at >= ${since30}
      GROUP BY date ORDER BY date
    `),
  ]);

  /* merge into unified daily map */
  const dayMap: Record<string, { gratitude: number; stories: number; sessions: number }> = {};
  const addDays = (rows: Array<{ date: string; count: number }>, key: "gratitude" | "stories" | "sessions") => {
    for (const r of rows) {
      if (!dayMap[r.date]) dayMap[r.date] = { gratitude: 0, stories: 0, sessions: 0 };
      dayMap[r.date][key] = Number(r.count);
    }
  };
  addDays(gratActivity.rows as any, "gratitude");
  addDays(storiesActivity.rows as any, "stories");
  addDays(sessionActivity.rows as any, "sessions");

  const activity = Object.entries(dayMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date, ...v }));

  /* --- streak calculation --- */
  const allDates = await db.execute<{ date: string }>(sql`
    SELECT DISTINCT DATE(created_at AT TIME ZONE 'UTC')::text AS date FROM gratitude_entries
    UNION
    SELECT DISTINCT DATE(created_at AT TIME ZONE 'UTC')::text FROM stories
    UNION
    SELECT DISTINCT DATE(completed_at AT TIME ZONE 'UTC')::text FROM ritual_sessions
    ORDER BY date DESC
  `);
  const dateSet = new Set((allDates.rows as any[]).map((r: any) => r.date as string));

  let currentStreak = 0;
  let longestStreak = 0;
  const today = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  const check = new Date(today);
  while (dateSet.has(fmt(check))) {
    currentStreak++;
    check.setDate(check.getDate() - 1);
  }

  // longest streak: walk all sorted dates
  const sortedDates = [...dateSet].sort();
  let run = 0;
  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0) { run = 1; continue; }
    const prev = new Date(sortedDates[i - 1]);
    const curr = new Date(sortedDates[i]);
    prev.setDate(prev.getDate() + 1);
    run = prev.toISOString().slice(0, 10) === curr.toISOString().slice(0, 10) ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
  }
  longestStreak = Math.max(longestStreak, currentStreak);

  /* --- 12-week grid (84 days) --- */
  const since84 = new Date();
  since84.setDate(since84.getDate() - 83);
  const weekGrid: Array<{ date: string; count: number }> = [];
  for (let i = 0; i < 84; i++) {
    const d = new Date(since84);
    d.setDate(since84.getDate() + i);
    const key = fmt(d);
    const g = dayMap[key]?.gratitude ?? 0;
    const s = dayMap[key]?.stories ?? 0;
    const r = dayMap[key]?.sessions ?? 0;
    weekGrid.push({ date: key, count: g + s + r });
  }

  /* --- top affirmations --- */
  const topAffirmations = await db
    .select({ id: affirmations.id, text: affirmations.text, playCount: affirmations.playCount })
    .from(affirmations)
    .orderBy(desc(affirmations.playCount))
    .limit(5);

  res.json({
    currentStreak,
    longestStreak,
    totalSessions: sessionsResult?.count ?? 0,
    totalSessionMinutes: Math.round((sessionsResult?.totalSeconds ?? 0) / 60),
    totalAffirmationsPlayed: sessionsResult?.totalAffirmations ?? 0,
    totalGratitudeEntries: gratitudeCount?.count ?? 0,
    totalStories: storiesCount?.count ?? 0,
    activity,
    topAffirmations,
    weekGrid,
  });
});

export default router;
