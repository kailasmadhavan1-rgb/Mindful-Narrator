import { Router } from "express";
import { db } from "@workspace/db";
import { affirmations, lifeAreas, gratitudeEntries, stories } from "@workspace/db";
import {
  ListAffirmationsQueryParams,
  CreateAffirmationBody,
  DeleteAffirmationParams,
  GenerateAffirmationsBody,
  GetAffirmationAudioParams,
} from "@workspace/api-zod";
import { eq, sql } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import { textToSpeech } from "@workspace/integrations-openai-ai-server/audio";

const router = Router();

router.get("/affirmations", async (req, res) => {
  const parsed = ListAffirmationsQueryParams.safeParse(req.query);
  const lifeAreaId = parsed.success ? parsed.data.lifeAreaId : undefined;

  const rows = await db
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
    .where(lifeAreaId ? eq(affirmations.lifeAreaId, lifeAreaId) : undefined)
    .orderBy(sql`${affirmations.createdAt} DESC`);

  res.json(rows);
});

router.post("/affirmations", async (req, res) => {
  const parsed = CreateAffirmationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const [aff] = await db
    .insert(affirmations)
    .values({
      text: parsed.data.text,
      lifeAreaId: parsed.data.lifeAreaId ?? null,
      source: "custom",
      playCount: 0,
    })
    .returning();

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
    .where(eq(affirmations.id, aff.id));

  res.status(201).json(row);
});

router.delete("/affirmations/:id", async (req, res) => {
  const parsed = DeleteAffirmationParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(affirmations).where(eq(affirmations.id, parsed.data.id));
  res.status(204).send();
});

router.post("/affirmations/generate", async (req, res) => {
  const parsed = GenerateAffirmationsBody.safeParse(req.body);
  const count = parsed.success && parsed.data.count ? parsed.data.count : 5;
  const lifeAreaId = parsed.success ? parsed.data.lifeAreaId : undefined;

  const recentGratitude = await db
    .select({ content: gratitudeEntries.content })
    .from(gratitudeEntries)
    .orderBy(sql`RANDOM()`)
    .limit(10);

  const recentStories = await db
    .select({ title: stories.title, content: stories.content })
    .from(stories)
    .orderBy(sql`RANDOM()`)
    .limit(5);

  const gratitudeContext = recentGratitude.map((g) => g.content).join("\n- ");
  const storiesContext = recentStories
    .map((s) => `${s.title}: ${s.content.slice(0, 200)}`)
    .join("\n- ");

  const systemPrompt = `You are a master hypnotherapist and life coach specializing in subconscious reprogramming. Your role is to create powerful, personal affirmations that speak directly to the subconscious mind. Affirmations should be:
- Written in first person present tense (I am, I have, I attract...)
- Emotionally resonant and specific to the person's actual experiences
- Hypnotic in quality — rhythmic, calm, confidence-building
- Short to medium length (one to two sentences each)
- Based on the user's actual words, gratitude, and stories`;

  const userPrompt = `Based on the following personal reflections from this person, generate exactly ${count} powerful affirmations that will help train their subconscious mind toward becoming their best self.

Their gratitude entries (things they appreciate in their life):
${gratitudeContext || "No entries yet"}

Their positive stories and accomplishments:
${storiesContext || "No stories yet"}

Generate ${count} affirmations. Return them as a JSON array of strings only, no other text. Example: ["I am...", "I have..."]`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.1",
    max_completion_tokens: 1024,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const content = response.choices[0]?.message?.content ?? "[]";
  let generatedTexts: string[] = [];
  try {
    generatedTexts = JSON.parse(content);
  } catch {
    generatedTexts = content
      .split("\n")
      .filter((line) => line.trim().startsWith('"') || line.trim().startsWith("-"))
      .map((line) => line.replace(/^[-*"]\s*/, "").replace(/",$/, "").trim())
      .filter(Boolean)
      .slice(0, count);
  }

  const inserted: typeof affirmations.$inferSelect[] = [];
  for (const text of generatedTexts.slice(0, count)) {
    const [aff] = await db
      .insert(affirmations)
      .values({
        text,
        lifeAreaId: lifeAreaId ?? null,
        source: "ai",
        playCount: 0,
      })
      .returning();
    inserted.push(aff);
  }

  const rows = await db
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
    .where(
      inserted.length > 0
        ? sql`${affirmations.id} IN (${sql.join(
            inserted.map((a) => sql`${a.id}`),
            sql`, `
          )})`
        : sql`FALSE`
    );

  res.json(rows);
});

router.get("/affirmations/:id/audio", async (req, res) => {
  const parsed = GetAffirmationAudioParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [aff] = await db
    .select()
    .from(affirmations)
    .where(eq(affirmations.id, parsed.data.id));

  if (!aff) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  await db
    .update(affirmations)
    .set({ playCount: aff.playCount + 1 })
    .where(eq(affirmations.id, aff.id));

  const audioBuffer = await textToSpeech(aff.text, "nova", "mp3");
  res.setHeader("Content-Type", "audio/mpeg");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.send(audioBuffer);
});

export default router;
