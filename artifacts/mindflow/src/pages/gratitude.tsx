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
import { Badge } from "@/components/ui/badge";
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
  useTranscribeVoice
} from "@workspace/api-client-react";
import { useVoiceRecorder } from "@workspace/integrations-openai-ai-react";

const formSchema = z.object({
  content: z.string().min(1, "Please write something you are grateful for."),
  lifeAreaId: z.number().nullable().optional(),
});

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
      }
    }
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      content: "",
      lifeAreaId: null,
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createMutation.mutate({
      data: {
        content: values.content,
        lifeAreaId: values.lifeAreaId,
        source: "text",
      },
    });
  };

  const { isRecording, startRecording, stopRecording } = useVoiceRecorder();
  const transcribeMutation = useTranscribeVoice();

  const handleVoiceRecord = async () => {
    if (isRecording) {
      const audioBlob = await stopRecording();
      if (audioBlob) {
        toast({ title: "Processing audio...", description: "Transcribing your voice." });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64data = (reader.result as string).split(',')[1];
          transcribeMutation.mutate(
            { data: { audio: base64data } },
            {
              onSuccess: (res) => {
                form.setValue("content", form.getValues("content") + " " + res.text);
                toast({ title: "Transcription complete" });
              },
              onError: () => {
                toast({ title: "Transcription failed", variant: "destructive" });
              }
            }
          );
        };
      }
    } else {
      startRecording();
    }
  };

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4 } }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl md:text-4xl font-serif text-primary/90 mb-2">Gratitude Journal</h1>
          <p className="text-muted-foreground">What are you thankful for today?</p>
        </div>
      </div>

      <Card className="bg-card/40 backdrop-blur-xl border-border/50 shadow-lg">
        <CardContent className="p-6">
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
                        className="min-h-[100px] resize-none bg-background/50 border-primary/10 focus-visible:ring-primary/30 text-lg"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-between items-center">
                <div className="flex gap-2">
                  <Button 
                    type="button" 
                    variant={isRecording ? "destructive" : "secondary"}
                    size="icon"
                    onClick={handleVoiceRecord}
                    className={`rounded-full transition-all ${isRecording ? 'animate-pulse' : ''}`}
                    disabled={transcribeMutation.isPending}
                  >
                    <Mic className="w-4 h-4" />
                  </Button>
                </div>
                <Button type="submit" disabled={createMutation.isPending} className="rounded-full px-6">
                  {createMutation.isPending ? "Saving..." : <><Send className="w-4 h-4 mr-2" /> Save</>}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-serif">Past Entries</h2>
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            <Filter className="w-4 h-4 text-muted-foreground mr-1" />
            <Badge 
              variant={filterAreaId === null ? "default" : "outline"} 
              className="cursor-pointer"
              onClick={() => setFilterAreaId(null)}
            >
              All
            </Badge>
            {!loadingAreas && lifeAreas?.map(area => (
              <Badge 
                key={area.id}
                variant={filterAreaId === area.id ? "default" : "outline"}
                className="cursor-pointer whitespace-nowrap"
                onClick={() => setFilterAreaId(area.id)}
              >
                {area.name}
              </Badge>
            ))}
          </div>
        </div>

        {loadingEntries ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full rounded-2xl bg-card/50" />)}
          </div>
        ) : entries?.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground border border-dashed rounded-2xl border-border/50">
            No gratitude entries found.
          </div>
        ) : (
          <motion.div variants={container} initial="hidden" animate="show" className="space-y-4">
            <AnimatePresence>
              {entries?.map(entry => (
                <motion.div key={entry.id} variants={item} layout exit={{ opacity: 0, scale: 0.95 }}>
                  <Card className="bg-card/30 backdrop-blur-sm hover-elevate transition-all duration-500 border-border/40 group">
                    <CardContent className="p-6 relative">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-primary/60 uppercase tracking-widest">
                            {format(new Date(entry.createdAt), "MMM d, yyyy")}
                          </span>
                          {entry.lifeAreaName && (
                            <Badge variant="secondary" className="bg-primary/10 text-primary border-0 text-xs">
                              {entry.lifeAreaName}
                            </Badge>
                          )}
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => deleteMutation.mutate({ id: entry.id })}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      <p className="text-card-foreground text-lg leading-relaxed font-serif whitespace-pre-wrap">{entry.content}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
  );
}
