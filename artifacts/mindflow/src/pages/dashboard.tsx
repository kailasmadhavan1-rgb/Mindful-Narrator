import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Play, Calendar, BookHeart, BookOpen, Volume2, Flame } from "lucide-react";
import { useState, useRef } from "react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useGetDashboardSummary, useGetDailyAffirmation, useGetRecentEntries, useGetRandomGratitudeReminder } from "@workspace/api-client-react";

export default function Dashboard() {
  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary();
  const { data: dailyAffirmation, isLoading: loadingDaily } = useGetDailyAffirmation();
  const { data: recentEntries, isLoading: loadingRecent } = useGetRecentEntries();
  const { data: randomReminder, isLoading: loadingReminder } = useGetRandomGratitudeReminder();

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
      
      audio.onended = () => {
        setIsPlaying(false);
        URL.revokeObjectURL(url);
      };
      
      await audio.play();
    } catch (err) {
      console.error(err);
      setIsPlaying(false);
    }
  };

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <motion.div 
      className="space-y-8"
      variants={container}
      initial="hidden"
      animate="show"
    >
      {/* Welcome & Daily Affirmation */}
      <motion.div variants={item} className="relative overflow-hidden rounded-3xl border border-primary/20 bg-card p-8 shadow-2xl">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 rounded-full bg-primary/20 blur-3xl opacity-50" />
        
        <div className="relative z-10">
          <h2 className="text-sm font-medium tracking-widest text-primary/80 uppercase mb-4">Today's Affirmation</h2>
          
          {loadingDaily ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-3/4 bg-primary/10" />
              <Skeleton className="h-10 w-1/2 bg-primary/10" />
            </div>
          ) : dailyAffirmation ? (
            <div className="space-y-6">
              <h1 className="text-3xl md:text-5xl font-serif text-card-foreground leading-tight">
                "{dailyAffirmation.text}"
              </h1>
              
              <div className="flex items-center gap-4">
                <Button 
                  size="lg" 
                  className="rounded-full gap-2 shadow-lg shadow-primary/20 transition-transform active:scale-95"
                  onClick={() => playDailyAffirmation(dailyAffirmation.id)}
                >
                  <Play className={`w-5 h-5 ${isPlaying ? 'animate-pulse text-white' : 'fill-current'}`} />
                  {isPlaying ? 'Playing...' : 'Listen'}
                </Button>
                {dailyAffirmation.lifeAreaName && (
                  <Badge variant="outline" className="bg-background/50 border-primary/30 text-primary-foreground backdrop-blur-sm">
                    {dailyAffirmation.lifeAreaName}
                  </Badge>
                )}
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground italic">Your journey begins with a single positive thought.</p>
          )}
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Gratitude", value: summary?.totalGratitudeEntries, icon: BookHeart, loading: loadingSummary },
          { label: "Stories", value: summary?.totalStories, icon: BookOpen, loading: loadingSummary },
          { label: "Affirmations", value: summary?.totalAffirmations, icon: Volume2, loading: loadingSummary },
          { label: "Day Streak", value: summary?.streakDays, icon: Flame, loading: loadingSummary, color: "text-orange-400" },
        ].map((stat, i) => (
          <Card key={i} className="bg-card/50 backdrop-blur-sm border-border/50 hover-elevate">
            <CardContent className="p-4 md:p-6 flex flex-col items-center text-center gap-3">
              <div className={`p-3 rounded-2xl bg-background shadow-inner ${stat.color || 'text-primary'}`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div>
                {stat.loading ? (
                  <Skeleton className="h-8 w-12 mx-auto mb-1" />
                ) : (
                  <p className="text-2xl font-semibold">{stat.value || 0}</p>
                )}
                <p className="text-xs text-muted-foreground uppercase tracking-wider">{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </motion.div>

      <div className="grid md:grid-cols-3 gap-8">
        {/* Recent Entries */}
        <motion.div variants={item} className="md:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-serif font-medium flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Recent Journey
            </h3>
          </div>
          
          <div className="space-y-4">
            {loadingRecent ? (
              [1, 2, 3].map(i => (
                <Skeleton key={i} className="h-24 w-full rounded-2xl" />
              ))
            ) : recentEntries?.gratitude.length === 0 && recentEntries?.stories.length === 0 ? (
              <div className="text-center p-10 border border-dashed border-border rounded-3xl text-muted-foreground bg-card/30">
                <p>No entries yet. Start your journey today.</p>
                <div className="flex gap-4 justify-center mt-4">
                  <Link href="/gratitude" className="text-primary hover:underline text-sm">Add Gratitude</Link>
                  <Link href="/stories" className="text-primary hover:underline text-sm">Add Story</Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {recentEntries?.gratitude.slice(0, 3).map(entry => (
                  <Card key={`g-${entry.id}`} className="bg-card/40 border-border/50 backdrop-blur-sm">
                    <CardContent className="p-5">
                      <div className="flex justify-between items-start mb-2">
                        <Badge variant="secondary" className="text-xs bg-primary/10 text-primary hover:bg-primary/20 border-0">Gratitude</Badge>
                        <span className="text-xs text-muted-foreground">{new Date(entry.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-card-foreground leading-relaxed">{entry.content}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Random Reminder */}
        <motion.div variants={item} className="space-y-4">
          <h3 className="text-lg font-serif font-medium flex items-center gap-2">
            <BookHeart className="w-5 h-5 text-primary" />
            Remember When
          </h3>
          
          <Card className="bg-gradient-to-br from-primary/10 to-transparent border-primary/20 h-full min-h-[200px] flex flex-col">
            <CardContent className="p-6 flex-1 flex flex-col justify-center text-center gap-4">
              {loadingReminder ? (
                <div className="space-y-3 w-full">
                  <Skeleton className="h-4 w-3/4 mx-auto" />
                  <Skeleton className="h-4 w-1/2 mx-auto" />
                </div>
              ) : randomReminder ? (
                <>
                  <p className="italic text-card-foreground leading-relaxed font-serif">"{randomReminder.content}"</p>
                  <p className="text-xs text-primary/60 uppercase tracking-widest mt-4">
                    {new Date(randomReminder.createdAt).toLocaleDateString()}
                  </p>
                </>
              ) : (
                <p className="text-muted-foreground text-sm">Add more gratitude entries to see reminders here.</p>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
