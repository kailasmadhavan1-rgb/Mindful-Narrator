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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  useListStories,
  getListStoriesQueryKey,
  useCreateStory,
  useDeleteStory,
  useListLifeAreas,
  useTranscribeVoice,
} from "@workspace/api-client-react";
import { useVoiceRecorder } from "@workspace/integrations-openai-ai-react";

const HERO = "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=1200&q=80&auto=format&fit=crop";

const formSchema = z.object({
  title: z.string().min(1, "Please provide a title for your story."),
  content: z.string().min(1, "Please write your story."),
  lifeAreaId: z.number().nullable().optional(),
});

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

export default function Stories() {
  const [filterAreaId, setFilterAreaId] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: stories, isLoading: loadingStories } = useListStories(
    filterAreaId ? { lifeAreaId: filterAreaId } : {}
  );
  const { data: lifeAreas, isLoading: loadingAreas } = useListLifeAreas();

  const createMutation = useCreateStory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListStoriesQueryKey() });
        form.reset({ title: "", content: "", lifeAreaId: null });
        toast({ title: "Story saved", description: "Your accomplishment has been recorded." });
      },
    },
  });

  const deleteMutation = useDeleteStory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListStoriesQueryKey() });
        toast({ title: "Story deleted" });
      },
    },
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { title: "", content: "", lifeAreaId: null },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createMutation.mutate({ data: { title: values.title, content: values.content, lifeAreaId: values.lifeAreaId, source: "text" } });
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
        <img src={HERO} alt="stories" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        <div className="absolute bottom-0 left-0 p-5">
          <span className="text-xs font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mb-1 inline-block" style={{ background: "#FEF3CD", color: "#B06000" }}>My Stories</span>
          <h1 className="text-white text-2xl font-extrabold leading-tight">Stories &amp; Accomplishments</h1>
          <p className="text-white/75 text-sm">Document your wins and positive narratives.</p>
        </div>
      </div>

      {/* Story Form */}
      <div className="g-card p-5">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Story title..." className="text-base font-bold border-none shadow-none bg-[#f8f9fa] focus-visible:ring-0" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Textarea placeholder="Tell the story of what happened..." className="min-h-[110px] resize-none border-none shadow-none bg-[#f8f9fa] focus-visible:ring-0" {...field} />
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
                style={{ background: isRecording ? "#FBBC04" : "#FEF3CD", color: isRecording ? "white" : "#B06000" }}
              >
                <Mic className="w-4 h-4" />
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="rounded-full px-6 font-bold"
                style={{ background: "#FBBC04", color: "#202124" }}
              >
                {createMutation.isPending ? "Saving..." : <><Send className="w-4 h-4 mr-2" />Save Story</>}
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
          className={`text-xs font-bold px-3 py-1.5 rounded-full transition-all ${filterAreaId === null ? "text-white" : "text-muted-foreground bg-white border border-border"}`}
          style={filterAreaId === null ? { background: "#FBBC04", color: "#202124" } : {}}
        >
          All
        </button>
        {!loadingAreas && lifeAreas?.map(area => (
          <button
            key={area.id}
            onClick={() => setFilterAreaId(filterAreaId === area.id ? null : area.id)}
            className={`text-xs font-bold px-3 py-1.5 rounded-full transition-all border ${filterAreaId === area.id ? "text-white border-transparent" : "text-muted-foreground bg-white border-border"}`}
            style={filterAreaId === area.id ? { background: area.color, borderColor: area.color } : {}}
          >
            {area.icon} {area.name}
          </button>
        ))}
      </div>

      {/* Stories List */}
      {loadingStories ? (
        <div className="space-y-3">{[1,2].map(i => <Skeleton key={i} className="h-36 w-full rounded-2xl" />)}</div>
      ) : stories?.length === 0 ? (
        <div className="text-center py-12 g-card text-muted-foreground">No stories found. Share your first accomplishment above.</div>
      ) : (
        <motion.div variants={container} initial="hidden" animate="show" className="space-y-3">
          <AnimatePresence>
            {stories?.map(story => (
              <motion.div key={story.id} variants={item} layout exit={{ opacity: 0, scale: 0.97 }}>
                <Card className="bg-white border-border shadow-sm hover:shadow-md transition-shadow rounded-2xl group overflow-hidden">
                  <div className="h-1 w-full" style={{ background: "linear-gradient(90deg,#FBBC04,#34A853)" }} />
                  <CardContent className="p-5">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-extrabold text-foreground">{story.title}</h3>
                        {story.lifeAreaName && (
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "#FEF3CD", color: "#B06000" }}>
                            {story.lifeAreaName}
                          </span>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-0 group-hover:opacity-100 h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => deleteMutation.mutate({ id: story.id })}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{story.content}</p>
                    <p className="mt-3 text-xs text-muted-foreground">{format(new Date(story.createdAt), "MMM d, yyyy")}</p>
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
