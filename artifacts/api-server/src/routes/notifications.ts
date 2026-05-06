import { Router } from "express";
import webpush from "web-push";
import { db } from "@workspace/db";
import { pushSubscriptions } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

const VAPID_PUBLIC  = process.env["VAPID_PUBLIC_KEY"]  ?? "";
const VAPID_PRIVATE = process.env["VAPID_PRIVATE_KEY"] ?? "";

if (VAPID_PUBLIC && VAPID_PRIVATE) {
  webpush.setVapidDetails("mailto:rebuildyou@app.local", VAPID_PUBLIC, VAPID_PRIVATE);
}

/* GET /api/notifications/vapid-public-key */
router.get("/notifications/vapid-public-key", (_req, res) => {
  res.json({ publicKey: VAPID_PUBLIC });
});

/* POST /api/notifications/subscribe */
router.post("/notifications/subscribe", async (req, res) => {
  const { endpoint, keys, reminderHour, reminderMinute, timezone } = req.body as {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    reminderHour: number;
    reminderMinute: number;
    timezone: string;
  };

  if (!endpoint || !keys?.p256dh || !keys?.auth) {
    res.status(400).json({ error: "Invalid subscription object" });
    return;
  }

  const [sub] = await db
    .insert(pushSubscriptions)
    .values({
      endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
      reminderHour: reminderHour ?? 7,
      reminderMinute: reminderMinute ?? 0,
      timezone: timezone ?? "UTC",
      reminderEnabled: true,
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        p256dh: keys.p256dh,
        auth: keys.auth,
        reminderHour: reminderHour ?? 7,
        reminderMinute: reminderMinute ?? 0,
        timezone: timezone ?? "UTC",
        reminderEnabled: true,
      },
    })
    .returning();

  res.json(sub);
});

/* PATCH /api/notifications/subscription — update reminder time */
router.patch("/notifications/subscription", async (req, res) => {
  const { endpoint, reminderHour, reminderMinute, reminderEnabled, timezone } = req.body as {
    endpoint: string;
    reminderHour?: number;
    reminderMinute?: number;
    reminderEnabled?: boolean;
    timezone?: string;
  };

  if (!endpoint) { res.status(400).json({ error: "endpoint required" }); return; }

  const updates: Partial<typeof pushSubscriptions.$inferInsert> = {};
  if (typeof reminderHour    === "number")  updates.reminderHour    = reminderHour;
  if (typeof reminderMinute  === "number")  updates.reminderMinute  = reminderMinute;
  if (typeof reminderEnabled === "boolean") updates.reminderEnabled = reminderEnabled;
  if (typeof timezone        === "string")  updates.timezone        = timezone;

  const [updated] = await db
    .update(pushSubscriptions)
    .set(updates)
    .where(eq(pushSubscriptions.endpoint, endpoint))
    .returning();

  if (!updated) { res.status(404).json({ error: "Subscription not found" }); return; }
  res.json(updated);
});

/* POST /api/notifications/test — send a test notification */
router.post("/notifications/test", async (req, res) => {
  const { endpoint } = req.body as { endpoint: string };
  const [sub] = await db
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.endpoint, endpoint))
    .limit(1);

  if (!sub) { res.status(404).json({ error: "Subscription not found" }); return; }

  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify({
        title: "🌅 Rebuild You",
        body: "This is your test reminder. Your morning ritual is ready!",
        url: "/ritual",
      })
    );
    res.json({ sent: true });
  } catch (err: any) {
    req.log.error({ err }, "Failed to send test push");
    res.status(500).json({ error: "Failed to send notification" });
  }
});

export { webpush };
export default router;
