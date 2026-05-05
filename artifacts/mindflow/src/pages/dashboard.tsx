import { motion } from "framer-motion";
import { Play, Pause, Flame, BookOpen, Heart, Headphones } from "lucide-react";
import { useState, useRef } from "react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  useGetDashboardSummary,
  useGetDailyAffirmation,
  useGetRecentEntries,
  useGetRandomGratitudeReminder,
} from "@workspace/api-client-react";

const HERO_IMAGE = "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80&auto=format&fit=crop";

const STAT_CONFIG = [
  { key: "totalGratitudeEntries", label: "Gratitude", icon: Heart,       color: "#EA4335", bg: "#FCE8E6", href: "/gratitude"    },
  { key: "totalStories",          label: "Stories",   icon: BookOpen,     color: "#FBBC04", bg: "#FEF3CD", href: "/stories"      },
  { key: "totalAffirmations",     label: "Affirm.",   icon: Headphones,   color: "#34A853", bg: "#E6F4EA", href: "/affirmations" },
  { key: "streakDays",            label: "Day Streak",icon: Flame,        color: "#4285F4", bg: "#E8F0FE", href: "/"             },
] as const;

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 320, damping: 26 } } };

export default function Dashboard() {
  const { data: summary,         isLoading: loadingSummary  } = useGetDashboardSummary();
  const { data: dailyAffirmation,isLoading: loadingDaily    } = useGetDailyAffirmation();
  const { data: recentEntries,   isLoading: loadingRecent   } = useGetRecentEntries();
  const { data: randomReminder,  isLoading: loadingReminder } = useGetRandomGratitudeReminder();

  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const playDailyAffirmation = async (id: number) => {
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }
    try {
      setIsPlaying(true);
      const res = await fetch(`/api/affirmations/${id}/audio`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => { setIsPlaying(false); URL.revokeObjectURL(url); };
      await audio.play();
    } catch { setIsPlaying(false); }
  };

  return (
    <motion.div className="space-y-6" variants={container} initial="hidden" animate="show">

      {/* Hero Banner */}
      <motion.div variants={item} className="relative rounded-2xl overflow-hidden shadow-md" style={{ height: 220 }}>
        <img src={HERO_IMAGE} alt="mountain sunrise" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        <div className="absolute bottom-0 left-0 p-6">
          <p className="text-white/80 text-xs font-semibold uppercase tracking-widest mb-1">Good morning</p>
          <h1 className="text-white text-3xl font-extrabold leading-tight drop-shadow">
            Rebuild <span style={{ color: "#FBBC04" }}>You</span> starts now
          </h1>
        </div>
      </motion.div>

      {/* Today's Affirmation */}
      <motion.div variants={item} className="g-card p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full opacity-10 -mr-12 -mt-12" style={{ background: "radial-gradient(circle,#4285F4,transparent)" }} />
        <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "#4285F4" }}>Today's Affirmation</p>

        {loadingDaily ? (
          <div className="space-y-2"><Skeleton className="h-8 w-3/4" /><Skeleton className="h-8 w-1/2" /></div>
        ) : dailyAffirmation ? (
          <div className="space-y-4">
            <p className="text-2xl font-bold text-foreground leading-snug">"{dailyAffirmation.text}"</p>
            <div className="flex items-center gap-3">
              <Button
                onClick={() => playDailyAffirmation(dailyAffirmation.id)}
                className="rounded-full gap-2 font-bold shadow-sm"
                style={{ background: "#4285F4" }}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
                {isPlaying ? "Pause" : "Listen"}
              </Button>
              {dailyAffirmation.lifeAreaName && (
                <span className="text-xs font-semibold px-3 py-1 rounded-full" style={{ background: "#E6F4EA", color: "#34A853" }}>
                  {dailyAffirmation.lifeAreaName}
                </span>
              )}
            </div>
          </div>
        ) : (
          <p className="text-muted-foreground">Start adding affirmations to see them here.</p>
        )}
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {STAT_CONFIG.map((stat) => {
          const Icon = stat.icon;
          const value = summary?.[stat.key as keyof typeof summary] ?? 0;
          return (
            <Link key={stat.key} href={stat.href}>
              <div className="g-card p-5 flex flex-col items-center text-center gap-2 cursor-pointer hover:shadow-md transition-shadow">
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ background: stat.bg }}>
                  <Icon className="w-5 h-5" style={{ color: stat.color }} />
                </div>
                {loadingSummary ? (
                  <Skeleton className="h-7 w-12" />
                ) : (
                  <span className="text-2xl font-extrabold" style={{ color: stat.color }}>{value}</span>
                )}
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{stat.label}</span>
              </div>
            </Link>
          );
        })}
      </motion.div>

      {/* Recent + Reminder */}
      <div className="grid md:grid-cols-3 gap-6">
        {/* Recent Journey */}
        <motion.div variants={item} className="md:col-span-2 space-y-3">
          <h2 className="text-base font-bold text-foreground">Recent Journey</h2>
          {loadingRecent ? (
            [1,2,3].map(i => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)
          ) : (!recentEntries?.gratitude.length && !recentEntries?.stories.length) ? (
            <div className="text-center py-10 g-card text-muted-foreground text-sm">
              No entries yet.{" "}
              <Link href="/gratitude" className="underline" style={{ color: "#4285F4" }}>Add your first gratitude</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentEntries?.gratitude.slice(0, 2).map(entry => (
                <div key={`g-${entry.id}`} className="g-card p-4">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-bold rounded-full px-2 py-0.5" style={{ background: "#FCE8E6", color: "#EA4335" }}>Gratitude</span>
                    <span className="text-xs text-muted-foreground">{new Date(entry.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm font-medium text-foreground leading-relaxed">{entry.content}</p>
                </div>
              ))}
              {recentEntries?.stories.slice(0, 1).map(story => (
                <div key={`s-${story.id}`} className="g-card p-4">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-bold rounded-full px-2 py-0.5" style={{ background: "#FEF3CD", color: "#B06000" }}>Story</span>
                    <span className="text-xs text-muted-foreground">{new Date(story.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm font-bold text-foreground">{story.title}</p>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{story.content}</p>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Remember When */}
        <motion.div variants={item} className="space-y-3">
          <h2 className="text-base font-bold text-foreground">Remember When</h2>
          <div className="g-card p-5 h-full min-h-[160px] flex flex-col justify-center" style={{ background: "linear-gradient(135deg,#E8F0FE 0%,#E6F4EA 100%)" }}>
            {loadingReminder ? (
              <div className="space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-1/2" /></div>
            ) : randomReminder ? (
              <>
                <p className="font-semibold text-foreground leading-relaxed text-sm">"{randomReminder.content}"</p>
                <p className="text-xs mt-3" style={{ color: "#4285F4" }}>
                  {new Date(randomReminder.createdAt).toLocaleDateString()}
                </p>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">Add gratitude entries to see reminders.</p>
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
