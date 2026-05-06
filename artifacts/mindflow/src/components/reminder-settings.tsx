import { useState, useEffect } from "react";
import { Bell, BellOff, Send, Check, AlertCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { useToast } from "@/hooks/use-toast";

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

function fmt12(h: number, m: number) {
  const ampm = h >= 12 ? "PM" : "AM";
  const h12  = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
}

export function ReminderSettings() {
  const { toast } = useToast();
  const { supported, permission, subscription, loading, error, subscribe, updateSettings, sendTest, unsubscribe } =
    usePushNotifications();

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [hour,    setHour]    = useState(7);
  const [minute,  setMinute]  = useState(0);
  const [enabled, setEnabled] = useState(true);
  const [testSent, setTestSent] = useState(false);

  useEffect(() => {
    if (error) toast({ title: "Notification error", description: error, variant: "destructive" });
  }, [error]);

  const handleEnable = async () => {
    const sub = await subscribe({ hour, minute, enabled: true, timezone: tz });
    if (sub) toast({ title: "Reminders enabled!", description: `You'll be reminded at ${fmt12(hour, minute)} daily.` });
  };

  const handleUpdate = async (newHour: number, newMinute: number, newEnabled: boolean) => {
    if (!subscription) return;
    await updateSettings({ endpoint: subscription.endpoint, hour: newHour, minute: newMinute, enabled: newEnabled, timezone: tz });
    toast({ title: "Reminder updated", description: newEnabled ? `Reminder set for ${fmt12(newHour, newMinute)}.` : "Reminder paused." });
  };

  const handleTest = async () => {
    if (!subscription) return;
    await sendTest(subscription.endpoint);
    setTestSent(true);
    setTimeout(() => setTestSent(false), 3000);
    toast({ title: "Test sent!", description: "Check your notification tray." });
  };

  const handleUnsubscribe = async () => {
    await unsubscribe();
    toast({ title: "Reminders disabled" });
  };

  if (!supported) {
    return (
      <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#FEF3CD] border border-[#FBBC04]/30">
        <AlertCircle className="w-5 h-5 text-[#B06000] shrink-0" />
        <p className="text-sm text-[#B06000] font-semibold">Push notifications aren't supported in this browser.</p>
      </div>
    );
  }

  /* Not yet subscribed */
  if (!subscription) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Hour</label>
            <select
              className="w-full border border-border rounded-xl px-3 py-2 text-sm font-semibold bg-[#f8f9fa] focus:outline-none focus:ring-2 focus:ring-[#4285F4]/30"
              value={hour}
              onChange={(e) => setHour(Number(e.target.value))}
            >
              {HOURS.map((h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Minute</label>
            <select
              className="w-full border border-border rounded-xl px-3 py-2 text-sm font-semibold bg-[#f8f9fa] focus:outline-none focus:ring-2 focus:ring-[#4285F4]/30"
              value={minute}
              onChange={(e) => setMinute(Number(e.target.value))}
            >
              {MINUTES.map((m) => <option key={m} value={m}>{String(m).padStart(2, "0")}</option>)}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 rounded-xl bg-[#E8F0FE]">
          <Clock className="w-4 h-4 text-[#4285F4] shrink-0" />
          <p className="text-sm font-semibold text-[#4285F4]">
            You'll be reminded at {fmt12(hour, minute)} in your local timezone ({tz})
          </p>
        </div>

        <Button
          className="w-full rounded-xl font-bold gap-2"
          style={{ background: "#4285F4" }}
          onClick={handleEnable}
          disabled={loading}
        >
          <Bell className="w-4 h-4" />
          {loading ? "Enabling..." : "Enable Daily Reminder"}
        </Button>

        {permission === "denied" && (
          <p className="text-xs text-destructive text-center font-semibold">
            Notifications are blocked. Please allow them in your browser settings.
          </p>
        )}
      </div>
    );
  }

  /* Already subscribed */
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between p-4 rounded-2xl bg-[#E6F4EA] border border-[#34A853]/30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#34A853] flex items-center justify-center">
            <Check className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-sm text-[#34A853]">Reminders are active</p>
            <p className="text-xs text-muted-foreground">{tz}</p>
          </div>
        </div>
        <Switch
          checked={enabled}
          onCheckedChange={(val) => {
            setEnabled(val);
            handleUpdate(hour, minute, val);
          }}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Hour</label>
          <select
            className="w-full border border-border rounded-xl px-3 py-2 text-sm font-semibold bg-[#f8f9fa]"
            value={hour}
            onChange={(e) => { const v = Number(e.target.value); setHour(v); handleUpdate(v, minute, enabled); }}
          >
            {HOURS.map((h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Minute</label>
          <select
            className="w-full border border-border rounded-xl px-3 py-2 text-sm font-semibold bg-[#f8f9fa]"
            value={minute}
            onChange={(e) => { const v = Number(e.target.value); setMinute(v); handleUpdate(hour, v, enabled); }}
          >
            {MINUTES.map((m) => <option key={m} value={m}>{String(m).padStart(2, "0")}</option>)}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-3 p-3 rounded-xl bg-[#E8F0FE]">
        <Clock className="w-4 h-4 text-[#4285F4] shrink-0" />
        <p className="text-sm font-semibold text-[#4285F4]">Daily reminder at {fmt12(hour, minute)}</p>
      </div>

      <div className="flex gap-3">
        <Button
          variant="outline"
          className="flex-1 rounded-xl font-bold gap-2"
          onClick={handleTest}
          disabled={loading || testSent}
        >
          {testSent ? <Check className="w-4 h-4 text-[#34A853]" /> : <Send className="w-4 h-4" />}
          {testSent ? "Sent!" : "Send Test"}
        </Button>
        <Button
          variant="outline"
          className="flex-1 rounded-xl font-bold gap-2 text-destructive hover:text-destructive"
          onClick={handleUnsubscribe}
          disabled={loading}
        >
          <BellOff className="w-4 h-4" />
          Disable
        </Button>
      </div>
    </div>
  );
}
