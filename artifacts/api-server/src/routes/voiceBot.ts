import { Router } from "express";
import { ElevenLabsClient } from "elevenlabs";
import { db } from "@workspace/db";
import { voiceProfiles, affirmations, lifeAreas } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router = Router();

function getClient() {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) throw new Error("ELEVENLABS_API_KEY is not set");
  return new ElevenLabsClient({ apiKey });
}

/* ── List voice profiles ─────────────────────────────────────── */
router.get("/voice-bot/profiles", async (req, res) => {
  const rows = await db.select().from(voiceProfiles).orderBy(sql`${voiceProfiles.createdAt} DESC`);
  res.json(rows);
});

/* ── Clone a voice from uploaded samples ────────────────────── */
router.post("/voice-bot/clone", async (req, res) => {
  const { name, samples } = req.body as { name: string; samples: string[] };

  if (!name || !samples?.length) {
    res.status(400).json({ error: "name and samples array of base64 audio are required" });
    return;
  }

  try {
    const client = getClient();

    // Convert base64 audio samples to Blobs
    const audioFiles: Blob[] = samples.map((b64: string, i: number) => {
      const binary = Buffer.from(b64, "base64");
      return new Blob([binary], { type: "audio/wav" });
    });

    const clonedVoice = await client.voices.ivc.create({
      name,
      files: audioFiles as File[],
    });

    const [profile] = await db
      .insert(voiceProfiles)
      .values({
        name,
        elevenLabsVoiceId: clonedVoice.voice_id,
        status: "ready",
      })
      .returning();

    res.status(201).json(profile);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    req.log?.error({ err }, "Voice clone failed");
    res.status(500).json({ error: msg });
  }
});

/* ── Delete a voice profile ──────────────────────────────────── */
router.delete("/voice-bot/profiles/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [profile] = await db.select().from(voiceProfiles).where(eq(voiceProfiles.id, id));
  if (!profile) { res.status(404).json({ error: "Not found" }); return; }

  try {
    const client = getClient();
    await client.voices.delete(profile.elevenLabsVoiceId);
  } catch {
    // ignore ElevenLabs errors on delete
  }

  await db.delete(voiceProfiles).where(eq(voiceProfiles.id, id));
  res.status(204).send();
});

/* ── Play an affirmation in a cloned voice ───────────────────── */
router.get("/voice-bot/profiles/:profileId/affirmations/:affirmationId/audio", async (req, res) => {
  const profileId = parseInt(req.params.profileId, 10);
  const affirmationId = parseInt(req.params.affirmationId, 10);
  if (isNaN(profileId) || isNaN(affirmationId)) {
    res.status(400).json({ error: "Invalid ids" });
    return;
  }

  const [profile] = await db.select().from(voiceProfiles).where(eq(voiceProfiles.id, profileId));
  if (!profile) { res.status(404).json({ error: "Profile not found" }); return; }

  const [aff] = await db.select().from(affirmations).where(eq(affirmations.id, affirmationId));
  if (!aff) { res.status(404).json({ error: "Affirmation not found" }); return; }

  try {
    const client = getClient();

    const audioStream = await client.textToSpeech.convert(profile.elevenLabsVoiceId, {
      text: aff.text,
      model_id: "eleven_multilingual_v2",
      output_format: "mp3_44100_128",
      voice_settings: { stability: 0.4, similarity_boost: 0.9, style: 0.2, use_speaker_boost: true },
    });

    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as ArrayBuffer));
    }

    await db.update(affirmations).set({ playCount: aff.playCount + 1 }).where(eq(affirmations.id, aff.id));

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    res.send(Buffer.concat(chunks));
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    req.log?.error({ err }, "Voice TTS failed");
    res.status(500).json({ error: msg });
  }
});

/* ── Speak custom text in a cloned voice ────────────────────── */
router.post("/voice-bot/profiles/:profileId/speak", async (req, res) => {
  const profileId = parseInt(req.params.profileId, 10);
  const { text } = req.body as { text: string };
  if (isNaN(profileId) || !text?.trim()) {
    res.status(400).json({ error: "profileId and text are required" });
    return;
  }

  const [profile] = await db.select().from(voiceProfiles).where(eq(voiceProfiles.id, profileId));
  if (!profile) { res.status(404).json({ error: "Profile not found" }); return; }

  try {
    const client = getClient();

    const audioStream = await client.textToSpeech.convert(profile.elevenLabsVoiceId, {
      text: text.trim(),
      model_id: "eleven_multilingual_v2",
      output_format: "mp3_44100_128",
      voice_settings: { stability: 0.4, similarity_boost: 0.9, style: 0.2, use_speaker_boost: true },
    });

    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as ArrayBuffer));
    }

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    res.send(Buffer.concat(chunks));
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    req.log?.error({ err }, "Voice speak failed");
    res.status(500).json({ error: msg });
  }
});

export default router;
