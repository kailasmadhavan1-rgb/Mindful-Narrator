import { useState, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Play, Pause, Sparkles, Plus, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  useListAffirmations,
  getListAffirmationsQueryKey,
  useCreateAffirmation,
  useDeleteAffirmation,
  useGenerateAffirmations,
} from "@workspace/api-client-react";

const HERO = "https://images.unsplash.com/photo-1545389336-cf090694435e?w=1200&q=80&auto=format&fit=crop";

const CARD_COLORS = [
  { bg: "#E8F0FE", text: "#4285F4", bar: "#4285F4" },
  { bg: "#FCE8E6", text: "#EA4335", bar: "#EA4335" },
  { bg: "#FEF3CD", text: "#B06000", bar: "#FBBC04" },
  { bg: "#E6F4EA", text: "#34A853", bar: "#34A853" },
];

const formSchema = z.object({
  text: z.string().min(1, "Please write an affirmation."),
  lifeAreaId: z.number().nullable().optional(),
});

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, scale: 0.95 }, show: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } };

export default function Affirmations() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isPlaying, setIsPlaying] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  const { data: affirmations, isLoading: loadingAffirmations } = useListAffirmations();

  const createMutation = useCreateAffirmation({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAffirmationsQueryKey() });
        setIsAddOpen(false);
        form.reset({ text: "", lifeAreaId: null });
        toast({ title: "Affirmation added" });
      },
    },
  });

  const generateMutation = useGenerateAffirmations({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAffirmationsQueryKey() });
        toast({ title: "Affirmations generated", description: "New AI affirmations added to your library." });
      },
    },
  });

  const deleteMutation = useDeleteAffirmation({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAffirmationsQueryKey() });
        toast({ title: "Affirmation deleted" });
      },
    },
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { text: "", lifeAreaId: null },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createMutation.mutate({ data: { text: values.text, lifeAreaId: values.lifeAreaId } });
  };

  const playAudio = async (id: number) => {
    if (isPlaying === id && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(null);
      return;
    }
    if (audioRef.current) audioRef.current.pause();
    try {
      setIsPlaying(id);
      const res = await fetch(`/api/affirmations/${id}/audio`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        setIsPlaying(null);
        URL.revokeObjectURL(url);
        queryClient.invalidateQueries({ queryKey: getListAffirmationsQueryKey() });
      };
      await audio.play();
    } catch { setIsPlaying(null); }
  };

  return (
    <div className="space-y-6">
      {/* Section Hero */}
      <div className="relative rounded-2xl overflow-hidden shadow-md" style={{ height: 180 }}>
        <img src={HERO} alt="meditation" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        <div className="absolute bottom-0 left-0 p-5">
          <span className="text-xs font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mb-1 inline-block" style={{ background: "#E6F4EA", color: "#34A853" }}>Affirmations</span>
          <h1 className="text-white text-2xl font-extrabold leading-tight">Affirmations Library</h1>
          <p className="text-white/75 text-sm">Words that shape your reality.</p>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex gap-3 flex-wrap">
        <Button
          onClick={() => generateMutation.mutate({ data: { count: 5 } })}
          disabled={generateMutation.isPending}
          className="rounded-full font-bold gap-2"
          style={{ background: "#34A853" }}
        >
          <Sparkles className="w-4 h-4" />
          {generateMutation.isPending ? "Generating..." : "Generate AI Affirmations"}
        </Button>

        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="rounded-full font-bold gap-2 border-border">
              <Plus className="w-4 h-4" /> Add Custom
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md bg-white">
            <DialogHeader>
              <DialogTitle className="text-2xl font-extrabold text-foreground">New Affirmation</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
                <FormField
                  control={form.control}
                  name="text"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Textarea
                          placeholder="I am..."
                          className="resize-none min-h-[120px] text-center text-lg font-semibold bg-[#f8f9fa] border-none focus-visible:ring-0"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={createMutation.isPending} className="w-full rounded-full font-bold" style={{ background: "#4285F4" }}>
                  {createMutation.isPending ? "Saving..." : "Save"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Affirmation Grid */}
      {loadingAffirmations ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-44 w-full rounded-2xl" />)}
        </div>
      ) : affirmations?.length === 0 ? (
        <div className="text-center py-20 g-card text-muted-foreground">
          <Sparkles className="w-10 h-10 mx-auto mb-3 opacity-20" />
          <p className="font-semibold">Your library is empty.</p>
          <p className="text-sm mt-1">Generate AI affirmations or add your own above.</p>
        </div>
      ) : (
        <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence>
            {affirmations?.map((aff, idx) => {
              const palette = CARD_COLORS[idx % CARD_COLORS.length];
              const playing = isPlaying === aff.id;
              return (
                <motion.div key={aff.id} variants={item} layout exit={{ opacity: 0, scale: 0.9 }}>
                  <Card className="bg-white border-border shadow-sm hover:shadow-md transition-all duration-300 h-full flex flex-col rounded-2xl overflow-hidden group">
                    <div className="h-1.5 w-full" style={{ background: palette.bar }} />
                    <CardContent className="p-6 flex-1 flex flex-col items-center text-center justify-between gap-4">
                      <p className="text-base font-bold leading-relaxed" style={{ color: palette.text }}>"{aff.text}"</p>

                      <div className="flex flex-col items-center gap-3 w-full">
                        <Button
                          size="icon"
                          onClick={() => playAudio(aff.id)}
                          className={`rounded-full w-12 h-12 shadow-md transition-transform active:scale-95 ${playing ? "pulse-rec" : ""}`}
                          style={{ background: palette.bg, color: palette.text, border: `2px solid ${palette.bar}` }}
                        >
                          {playing
                            ? <Pause className="w-5 h-5" style={{ color: palette.text }} />
                            : <Play className="w-5 h-5 fill-current" style={{ color: palette.text }} />
                          }
                        </Button>

                        <div className="flex justify-between items-center w-full text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                          <span>{aff.playCount} plays</span>
                          <div className="flex items-center gap-1">
                            {aff.source === "ai" && (
                              <span className="font-bold px-1.5 py-0.5 rounded" style={{ background: palette.bg, color: palette.text }}>AI</span>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-muted-foreground hover:text-destructive"
                              onClick={() => deleteMutation.mutate({ id: aff.id })}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
