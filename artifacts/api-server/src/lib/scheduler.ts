import cron from "node-cron";
import webpush from "web-push";
import { db } from "@workspace/db";
import { pushSubscriptions } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

const AFFIRMATIONS = [
  "I am becoming the best version of myself with every breath I take.",
  "My mind is calm, clear, and open to infinite possibilities.",
  "I attract abundance, love, and growth into my life naturally.",
  "Every challenge I face is an opportunity to grow stronger.",
  "I speak my truth with confidence and the world receives me with warmth.",
  "Today I choose to show up fully for myself.",
  "My subconscious mind is being reprogrammed for success and joy.",
];

export function startScheduler() {
  /* Run every minute — check which subscriptions should fire now */
  cron.schedule("* * * * *", async () => {
    try {
      const now = new Date();
      const utcH = now.getUTCHours();
      const utcM = now.getUTCMinutes();

      const subs = await db
        .select()
        .from(pushSubscriptions)
        .where(eq(pushSubscriptions.reminderEnabled, true));

      for (const sub of subs) {
        /* Convert sub's timezone offset to a UTC match */
        let targetH = sub.reminderHour;
        let targetM = sub.reminderMinute;

        /* Approximate tz offset from IANA string using Intl */
        try {
          const ref = new Date();
          const localStr = ref.toLocaleString("en-US", { timeZone: sub.timezone, hour: "numeric", minute: "numeric", hour12: false });
          const [lh, lm] = localStr.split(":").map(Number);
          const localTotal = lh * 60 + lm;
          const utcTotal   = ref.getUTCHours() * 60 + ref.getUTCMinutes();
          const offsetMins = localTotal - utcTotal;
          const utcTarget  = ((targetH * 60 + targetM - offsetMins) % 1440 + 1440) % 1440;
          targetH = Math.floor(utcTarget / 60);
          targetM = utcTarget % 60;
        } catch { /* use raw hour/min if tz fails */ }

        if (utcH !== targetH || utcM !== targetM) continue;

        const affirmation = AFFIRMATIONS[Math.floor(Math.random() * AFFIRMATIONS.length)];

        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            JSON.stringify({
              title: "🌅 Morning Ritual Time",
              body: affirmation,
              url: "/ritual",
            })
          );
          logger.info({ endpoint: sub.endpoint.slice(0, 40) }, "Push reminder sent");
        } catch (err: any) {
          if (err.statusCode === 410) {
            /* Subscription expired — remove it */
            await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, sub.endpoint));
            logger.info("Removed expired push subscription");
          } else {
            logger.warn({ err }, "Failed to send push reminder");
          }
        }
      }
    } catch (err) {
      logger.error({ err }, "Scheduler error");
    }
  });

  logger.info("Reminder scheduler started");
}
