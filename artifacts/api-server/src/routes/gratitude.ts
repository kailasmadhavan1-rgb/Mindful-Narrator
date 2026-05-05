import { Router } from "express";
import { db } from "@workspace/db";
import { gratitudeEntries, lifeAreas } from "@workspace/db";
import {
  ListGratitudeEntriesQueryParams,
  CreateGratitudeEntryBody,
  GetGratitudeEntryParams,
  DeleteGratitudeEntryParams,
} from "@workspace/api-zod";
import { eq, sql } from "drizzle-orm";

const router = Router();

router.get("/gratitude", async (req, res) => {
  const parsed = ListGratitudeEntriesQueryParams.safeParse(req.query);
  const lifeAreaId = parsed.success ? parsed.data.lifeAreaId : undefined;

  const rows = await db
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
    .where(lifeAreaId ? eq(gratitudeEntries.lifeAreaId, lifeAreaId) : undefined)
    .orderBy(sql`${gratitudeEntries.createdAt} DESC`);

  res.json(rows);
});

router.post("/gratitude", async (req, res) => {
  const parsed = CreateGratitudeEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const [entry] = await db
    .insert(gratitudeEntries)
    .values({
      content: parsed.data.content,
      lifeAreaId: parsed.data.lifeAreaId ?? null,
      source: parsed.data.source ?? "text",
    })
    .returning();

  const [row] = await db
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
    .where(eq(gratitudeEntries.id, entry.id));

  res.status(201).json(row);
});

router.get("/gratitude/random", async (req, res) => {
  const rows = await db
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
    .orderBy(sql`RANDOM()`)
    .limit(1);

  if (rows.length === 0) {
    res.status(404).json({ error: "No gratitude entries found" });
    return;
  }
  res.json(rows[0]);
});

router.get("/gratitude/:id", async (req, res) => {
  const parsed = GetGratitudeEntryParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [row] = await db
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
    .where(eq(gratitudeEntries.id, parsed.data.id));

  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(row);
});

router.delete("/gratitude/:id", async (req, res) => {
  const parsed = DeleteGratitudeEntryParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(gratitudeEntries).where(eq(gratitudeEntries.id, parsed.data.id));
  res.status(204).send();
});

export default router;
