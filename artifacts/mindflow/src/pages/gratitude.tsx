import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { Mic, Send, Trash2, Filter } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  useListGratitudeEntries,
  getListGratitudeEntriesQueryKey,
  useCreateGratitudeEntry,
  useDeleteGratitudeEntry,
  useListLifeAreas,
  useTranscribeVoice,
} from "@workspace/api-client-react";
import { useVoiceRecorder } from "@workspace/integrations-openai-ai-react";

const HERO = "https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=1200&q=80&auto=format&fit=crop";

const formSchema = z.object({
  content: z.string().min(1, "Please write something you are grateful for."),
  lifeAreaId: z.number().nullable().optional(),
});

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

export default function Gratitude() {
  const [filterAreaId, setFilterAreaId] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: entries, isLoading: loadingEntries } = useListGratitudeEntries(
    filterAreaId ? { lifeAreaId: filterAreaId } : {}
  );
  const { data: lifeAreas, isLoading: loadingAreas } = useListLifeAreas();

  const createMutation = useCreateGratitudeEntry({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGratitudeEntriesQueryKey() });
        form.reset({ content: "", lifeAreaId: null });
        toast({ title: "Entry saved", description: "Your gratitude has been recorded." });
      },
    },
  });

  const deleteMutation = useDeleteGratitudeEntry({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListGratitudeEntriesQueryKey() });
        toast({ title: "Entry deleted" });
      },
    },
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { content: "", lifeAreaId: null },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createMutation.mutate({ data: { content: values.content, lifeAreaId: values.lifeAreaId, source: "text" } });
  };

  const { isRecording, startRecording, stopRecording } = useVoiceRecorder();
  const transcribeMutation = useTranscribeVoice();

  const handleVoiceRecord = async () => {
    if (isRecording) {
      const audioBlob = await stopRecording();
      if (audioBlob) {
        toast({ title: "Processing audio..." });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64data = (reader.result as string).split(",")[1];
          transcribeMutation.mutate(
            { data: { audio: base64data } },
            {
              onSuccess: (res) => {
                form.setValue("content", (form.getValues("content") + " " + res.text).trim());
                toast({ title: "Transcription complete" });
              },
              onError: () => toast({ title: "Transcription failed", variant: "destructive" }),
            }
          );
        };
      }
    } else {
      startRecording();
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Section Hero */}
      <div className="relative rounded-2xl overflow-hidden shadow-md" style={{ height: 180 }}>
        <img src={HERO} alt="gratitude" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
        <div className="absolute bottom-0 left-0 p-5">
          <span className="text-xs font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mb-1 inline-block" style={{ background: "#FCE8E6", color: "#EA4335" }}>Gratitude</span>
          <h1 className="text-white text-2xl font-extrabold leading-tight">Gratitude Journal</h1>
          <p className="text-white/75 text-sm">What are you thankful for today?</p>
        </div>
      </div>

      {/* Entry Form */}
      <div className="g-card p-5">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Textarea
                      placeholder="I am grateful for..."
                      className="min-h-[100px] resize-none text-base border-none shadow-none focus-visible:ring-0 bg-[#f8f9fa]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-between items-center">
              <Button
                type="button"
                size="icon"
                onClick={handleVoiceRecord}
                disabled={transcribeMutation.isPending}
                className={`rounded-full w-10 h-10 ${isRecording ? "pulse-rec" : ""}`}
                style={{ background: isRecording ? "#EA4335" : "#FCE8E6", color: isRecording ? "white" : "#EA4335" }}
              >
                <Mic className="w-4 h-4" />
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="rounded-full px-6 font-bold"
                style={{ background: "#EA4335" }}
              >
                {createMutation.isPending ? "Saving..." : <><Send className="w-4 h-4 mr-2" />Save</>}
              </Button>
            </div>
          </form>
        </Form>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <button
          onClick={() => setFilterAreaId(null)}
          className={`text-xs font-bold px-3 py-1.5 rounded-full transition-all ${filterAreaId === null ? "text-white" : "text-muted-foreground bg-white border border-border hover:bg-muted"}`}
          style={filterAreaId === null ? { background: "#EA4335" } : {}}
        >
          All
        </button>
        {!loadingAreas && lifeAreas?.map(area => (
          <button
            key={area.id}
            onClick={() => setFilterAreaId(filterAreaId === area.id ? null : area.id)}
            className={`text-xs font-bold px-3 py-1.5 rounded-full transition-all border ${filterAreaId === area.id ? "text-white border-transparent" : "text-muted-foreground bg-white border-border hover:bg-muted"}`}
            style={filterAreaId === area.id ? { background: area.color, borderColor: area.color } : {}}
          >
            {area.icon} {area.name}
          </button>
        ))}
      </div>

      {/* Entries */}
      {loadingEntries ? (
        <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)}</div>
      ) : entries?.length === 0 ? (
        <div className="text-center py-12 g-card text-muted-foreground">No entries yet. Write your first gratitude above.</div>
      ) : (
        <motion.div variants={container} initial="hidden" animate="show" className="space-y-3">
          <AnimatePresence>
            {entries?.map(entry => (
              <motion.div key={entry.id} variants={item} layout exit={{ opacity: 0, scale: 0.97 }}>
                <Card className="bg-white border-border shadow-sm hover:shadow-md transition-shadow rounded-2xl group">
                  <CardContent className="p-5">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-muted-foreground">{format(new Date(entry.createdAt), "MMM d, yyyy")}</span>
                        {entry.lifeAreaName && (
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "#FCE8E6", color: "#EA4335" }}>
                            {entry.lifeAreaName}
                          </span>
                        )}
                        {entry.source === "voice" && (
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "#E8F0FE", color: "#4285F4" }}>Voice</span>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-0 group-hover:opacity-100 h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => deleteMutation.mutate({ id: entry.id })}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                    <p className="text-base font-medium text-foreground leading-relaxed">{entry.content}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
