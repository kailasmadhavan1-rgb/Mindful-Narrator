import { useState, useEffect, useCallback } from "react";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

export interface ReminderSettings {
  hour: number;
  minute: number;
  enabled: boolean;
  timezone: string;
}

export function usePushNotifications() {
  const [supported, setSupported]         = useState(false);
  const [permission, setPermission]       = useState<NotificationPermission>("default");
  const [subscription, setSubscription]   = useState<PushSubscription | null>(null);
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState<string | null>(null);

  useEffect(() => {
    setSupported("serviceWorker" in navigator && "PushManager" in window);
    setPermission(Notification.permission);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        reg?.pushManager.getSubscription().then(setSubscription);
      });
    }
  }, []);

  const subscribe = useCallback(async (settings: ReminderSettings) => {
    setLoading(true);
    setError(null);
    try {
      /* Register service worker */
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;

      /* Get VAPID public key */
      const { publicKey } = await fetch("/api/notifications/vapid-public-key").then((r) => r.json());

      /* Request push permission */
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") throw new Error("Notification permission denied");

      /* Subscribe browser */
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
      setSubscription(sub);

      /* Send subscription to server */
      const subJson = sub.toJSON();
      await fetch("/api/notifications/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: sub.endpoint,
          keys: subJson.keys,
          reminderHour: settings.hour,
          reminderMinute: settings.minute,
          timezone: settings.timezone,
        }),
      });

      return sub;
    } catch (err: any) {
      setError(err.message ?? "Failed to enable notifications");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateSettings = useCallback(async (settings: Partial<ReminderSettings> & { endpoint: string }) => {
    setLoading(true);
    setError(null);
    try {
      await fetch("/api/notifications/subscription", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: settings.endpoint,
          reminderHour: settings.hour,
          reminderMinute: settings.minute,
          reminderEnabled: settings.enabled,
          timezone: settings.timezone,
        }),
      });
    } catch (err: any) {
      setError(err.message ?? "Failed to update settings");
    } finally {
      setLoading(false);
    }
  }, []);

  const sendTest = useCallback(async (endpoint: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint }),
      });
      if (!res.ok) throw new Error("Test failed");
    } catch (err: any) {
      setError(err.message ?? "Test failed");
    } finally {
      setLoading(false);
    }
  }, []);

  const unsubscribe = useCallback(async () => {
    if (!subscription) return;
    await subscription.unsubscribe();
    setSubscription(null);
  }, [subscription]);

  return { supported, permission, subscription, loading, error, subscribe, updateSettings, sendTest, unsubscribe };
}
