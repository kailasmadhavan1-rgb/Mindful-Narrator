import { Router } from "express";
import { db } from "@workspace/db";
import { lifeAreas, insertLifeAreaSchema } from "@workspace/db";
import { CreateLifeAreaBody, DeleteLifeAreaParams } from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/life-areas", async (req, res) => {
  const areas = await db.select().from(lifeAreas).orderBy(lifeAreas.createdAt);
  res.json(areas);
});

router.post("/life-areas", async (req, res) => {
  const parsed = CreateLifeAreaBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const [area] = await db.insert(lifeAreas).values(parsed.data).returning();
  res.status(201).json(area);
});

router.delete("/life-areas/:id", async (req, res) => {
  const parsed = DeleteLifeAreaParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(lifeAreas).where(eq(lifeAreas.id, parsed.data.id));
  res.status(204).send();
});

export default router;
