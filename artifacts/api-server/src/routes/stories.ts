import { Router } from "express";
import { db } from "@workspace/db";
import { stories, lifeAreas } from "@workspace/db";
import {
  ListStoriesQueryParams,
  CreateStoryBody,
  GetStoryParams,
  DeleteStoryParams,
} from "@workspace/api-zod";
import { eq, sql } from "drizzle-orm";

const router = Router();

router.get("/stories", async (req, res) => {
  const parsed = ListStoriesQueryParams.safeParse(req.query);
  const lifeAreaId = parsed.success ? parsed.data.lifeAreaId : undefined;

  const rows = await db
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
    .where(lifeAreaId ? eq(stories.lifeAreaId, lifeAreaId) : undefined)
    .orderBy(sql`${stories.createdAt} DESC`);

  res.json(rows);
});

router.post("/stories", async (req, res) => {
  const parsed = CreateStoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const [story] = await db
    .insert(stories)
    .values({
      title: parsed.data.title,
      content: parsed.data.content,
      lifeAreaId: parsed.data.lifeAreaId ?? null,
      source: parsed.data.source ?? "text",
    })
    .returning();

  const [row] = await db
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
    .where(eq(stories.id, story.id));

  res.status(201).json(row);
});

router.get("/stories/:id", async (req, res) => {
  const parsed = GetStoryParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [row] = await db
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
    .where(eq(stories.id, parsed.data.id));

  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(row);
});

router.delete("/stories/:id", async (req, res) => {
  const parsed = DeleteStoryParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(stories).where(eq(stories.id, parsed.data.id));
  res.status(204).send();
});

export default router;
