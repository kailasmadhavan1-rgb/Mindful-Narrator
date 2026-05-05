import { Router } from "express";
import { TranscribeVoiceBody } from "@workspace/api-zod";
import { speechToText } from "@workspace/integrations-openai-ai-server/audio";

const router = Router();

router.post("/voice/transcribe", async (req, res) => {
  const parsed = TranscribeVoiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const audioBuffer = Buffer.from(parsed.data.audio, "base64");
  const text = await speechToText(audioBuffer);
  res.json({ text });
});

export default router;
