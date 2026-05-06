import { useQuery } from "@tanstack/react-query";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, Cell,
} from "recharts";
import { Flame, Zap, BookOpen, Heart, Sun, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format, parseISO } from "date-fns";

const HERO = "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80&auto=format&fit=crop";

interface ProgressData {
  currentStreak: number;
  longestStreak: number;
  totalSessions: number;
  totalSessionMinutes: number;
  totalAffirmationsPlayed: number;
  totalGratitudeEntries: number;
  totalStories: number;
  activity: Array<{ date: string; gratitude: number; stories: number; sessions: number }>;
  topAffirmations: Array<{ id: number; text: string; playCount: number }>;
  weekGrid: Array<{ date: string; count: number }>;
}

const BRAND = ["#4285F4", "#EA4335", "#FBBC04", "#34A853"];

function StatCard({ icon: Icon, color, bg, label, value, sub }: {
  icon: typeof Flame; color: string; bg: string; label: string; value: string | number; sub?: string;
}) {
  return (
    <div className="g-card p-5 flex items-center gap-4">
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: bg }}>
        <Icon className="w-6 h-6" style={{ color }} />
      </div>
      <div>
        <p className="text-2xl font-extrabold text-foreground">{value}</p>
        <p className="text-sm font-semibold text-muted-foreground">{label}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-border rounded-xl p-3 shadow-lg text-sm">
      <p className="font-bold text-foreground mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} className="font-semibold" style={{ color: p.color }}>
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
};

export default function Progress() {
  const { data, isLoading } = useQuery<ProgressData>({
    queryKey: ["progress"],
    queryFn: () => fetch("/api/progress/overview").then(r => r.json()),
  });

  const activityData = data?.activity.map(d => ({
    ...d,
    label: format(parseISO(d.date), "MMM d"),
  })) ?? [];

  const maxCount = Math.max(...(data?.weekGrid.map(d => d.count) ?? [1]), 1);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Hero */}
      <div className="relative rounded-2xl overflow-hidden shadow-md" style={{ height: 180 }}>
        <img src={HERO} alt="progress" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
        <div className="absolute bottom-0 left-0 p-6">
          <span className="text-xs font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mb-1 inline-block" style={{ background: "#E8F0FE", color: "#4285F4" }}>Progress</span>
          <h1 className="text-white text-3xl font-extrabold leading-tight">Your Journey</h1>
          <p className="text-white/75 text-sm">Track your consistency and growth over time.</p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {isLoading ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />) : (
          <>
            <StatCard icon={Flame}   color="#EA4335" bg="#FCE8E6" label="Day Streak"       value={data?.currentStreak ?? 0}          sub={`Best: ${data?.longestStreak ?? 0} days`} />
            <StatCard icon={Sun}     color="#FBBC04" bg="#FEF3CD" label="Ritual Sessions"  value={data?.totalSessions ?? 0}          sub={`${data?.totalSessionMinutes ?? 0} min total`} />
            <StatCard icon={Zap}     color="#4285F4" bg="#E8F0FE" label="Affirmations Played" value={data?.totalAffirmationsPlayed ?? 0} />
            <StatCard icon={Heart}   color="#34A853" bg="#E6F4EA" label="Journal Entries"  value={(data?.totalGratitudeEntries ?? 0) + (data?.totalStories ?? 0)} sub={`${data?.totalGratitudeEntries ?? 0} gratitude · ${data?.totalStories ?? 0} stories`} />
          </>
        )}
      </div>

      {/* 30-day activity chart */}
      <div className="g-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5" style={{ color: "#4285F4" }} />
          <p className="font-extrabold text-foreground">30-Day Activity</p>
        </div>
        {isLoading ? <Skeleton className="h-48" /> : activityData.length === 0 ? (
          <p className="text-muted-foreground text-sm py-8 text-center">No activity yet — start journaling and doing rituals to see your progress here.</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={activityData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gGratitude" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EA4335" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#EA4335" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gStories" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FBBC04" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#FBBC04" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gSessions" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4285F4" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#4285F4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#5f6368" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11, fill: "#5f6368" }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, fontWeight: 600 }} />
              <Area type="monotone" dataKey="gratitude" name="Gratitude" stroke="#EA4335" strokeWidth={2} fill="url(#gGratitude)" />
              <Area type="monotone" dataKey="stories"   name="Stories"   stroke="#FBBC04" strokeWidth={2} fill="url(#gStories)" />
              <Area type="monotone" dataKey="sessions"  name="Rituals"   stroke="#4285F4" strokeWidth={2} fill="url(#gSessions)" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Consistency heatmap (12 weeks) */}
      <div className="g-card p-5 space-y-4">
        <p className="font-extrabold text-foreground">12-Week Consistency</p>
        {isLoading ? <Skeleton className="h-24" /> : (
          <div className="space-y-1">
            <div className="flex gap-1 flex-wrap">
              {(data?.weekGrid ?? []).map((d, i) => {
                const intensity = d.count === 0 ? 0 : Math.min(d.count / maxCount, 1);
                const col = BRAND[i % BRAND.length];
                return (
                  <div
                    key={i}
                    title={`${d.date}: ${d.count} activities`}
                    className="w-5 h-5 rounded-sm transition-all"
                    style={{
                      background: d.count === 0
                        ? "#f1f3f4"
                        : `${col}${Math.round(30 + intensity * 200).toString(16).padStart(2, "0")}`,
                    }}
                  />
                );
              })}
            </div>
            <div className="flex justify-between text-xs text-muted-foreground pt-1">
              <span>12 weeks ago</span>
              <span>Today</span>
            </div>
          </div>
        )}
      </div>

      {/* Top affirmations */}
      {(data?.topAffirmations?.length ?? 0) > 0 && (
        <div className="g-card p-5 space-y-4">
          <p className="font-extrabold text-foreground">Most Played Affirmations</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={data!.topAffirmations.slice(0, 5)} layout="vertical" margin={{ left: 0, right: 30, top: 0, bottom: 0 }}>
              <XAxis type="number" tick={{ fontSize: 11, fill: "#5f6368" }} tickLine={false} axisLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="text" tick={false} width={0} />
              <Tooltip formatter={(v: any) => [`${v} plays`, "Count"]} labelFormatter={() => ""} />
              <Bar dataKey="playCount" radius={[0, 8, 8, 0]} barSize={24}>
                {data!.topAffirmations.slice(0, 5).map((_, i) => (
                  <Cell key={i} fill={BRAND[i % BRAND.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="space-y-2">
            {data!.topAffirmations.slice(0, 5).map((a, i) => (
              <div key={a.id} className="flex items-center gap-3">
                <span className="text-xs font-bold w-5 text-center" style={{ color: BRAND[i % BRAND.length] }}>{i + 1}</span>
                <p className="text-sm text-foreground flex-1 leading-snug">{a.text}</p>
                <span className="text-xs font-bold text-muted-foreground shrink-0">{a.playCount}×</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Breakdown stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="g-card p-5 flex flex-col items-center justify-center text-center gap-2">
          <BookOpen className="w-8 h-8" style={{ color: "#FBBC04" }} />
          <p className="text-3xl font-extrabold text-foreground">{data?.totalStories ?? 0}</p>
          <p className="text-sm font-semibold text-muted-foreground">Stories Written</p>
        </div>
        <div className="g-card p-5 flex flex-col items-center justify-center text-center gap-2">
          <Heart className="w-8 h-8" style={{ color: "#EA4335" }} />
          <p className="text-3xl font-extrabold text-foreground">{data?.totalGratitudeEntries ?? 0}</p>
          <p className="text-sm font-semibold text-muted-foreground">Gratitude Moments</p>
        </div>
      </div>
    </div>
  );
}
