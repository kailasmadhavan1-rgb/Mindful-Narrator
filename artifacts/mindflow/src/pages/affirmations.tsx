import { useState, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Play, Sparkles, Plus, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  useGenerateAffirmations
} from "@workspace/api-client-react";

const formSchema = z.object({
  text: z.string().min(1, "Please write an affirmation."),
  lifeAreaId: z.number().nullable().optional(),
});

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
      }
    }
  });

  const deleteMutation = useDeleteAffirmation({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAffirmationsQueryKey() });
        toast({ title: "Affirmation deleted" });
      }
    }
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      text: "",
      lifeAreaId: null,
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createMutation.mutate({
      data: {
        text: values.text,
        lifeAreaId: values.lifeAreaId,
      },
    });
  };

  const playAudio = async (id: number) => {
    if (isPlaying === id && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(null);
      return;
    }
    
    if (audioRef.current) {
      audioRef.current.pause();
    }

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
        // Refresh to update play count
        queryClient.invalidateQueries({ queryKey: getListAffirmationsQueryKey() });
      };
      
      await audio.play();
    } catch (err) {
      console.error(err);
      setIsPlaying(null);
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
    hidden: { opacity: 0, scale: 0.95 },
    show: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-serif text-primary/90 mb-2">Affirmations Library</h1>
          <p className="text-muted-foreground">Words that shape your reality.</p>
        </div>
        
        <div className="flex gap-3">
          <Button 
            variant="secondary" 
            onClick={() => generateMutation.mutate({ data: { count: 3 } })}
            disabled={generateMutation.isPending}
            className="rounded-full"
          >
            {generateMutation.isPending ? "Generating..." : <><Sparkles className="w-4 h-4 mr-2 text-primary" /> Generate AI</>}
          </Button>
          
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-full">
                <Plus className="w-4 h-4 mr-2" /> Add Custom
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-card border-primary/20">
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl text-primary">New Affirmation</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
                  <FormField
                    control={form.control}
                    name="text"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Textarea 
                            placeholder="I am..." 
                            className="resize-none bg-background/50 border-primary/20 text-lg font-serif text-center py-8"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end">
                    <Button type="submit" disabled={createMutation.isPending} className="rounded-full px-8">
                      {createMutation.isPending ? "Saving..." : "Save"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {loadingAffirmations ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-48 w-full rounded-3xl bg-card/50" />)}
        </div>
      ) : affirmations?.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground border border-dashed rounded-3xl border-border/50 bg-card/20">
          <Sparkles className="w-10 h-10 mx-auto mb-4 opacity-20" />
          <p className="text-lg font-serif">Your library is empty.</p>
          <p className="text-sm mt-2">Generate AI affirmations or add your own.</p>
        </div>
      ) : (
        <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {affirmations?.map(aff => (
              <motion.div key={aff.id} variants={item} layout exit={{ opacity: 0, scale: 0.9 }}>
                <Card className="bg-card/40 backdrop-blur-xl hover-elevate transition-all duration-500 border-primary/10 h-full flex flex-col group relative overflow-hidden rounded-3xl">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none group-hover:bg-primary/10 transition-colors" />
                  
                  <CardContent className="p-8 flex-1 flex flex-col items-center text-center justify-center relative z-10">
                    <p className="text-xl font-serif leading-relaxed mb-6">"{aff.text}"</p>
                    
                    <div className="mt-auto flex flex-col items-center gap-4 w-full">
                      <Button 
                        size="icon"
                        variant={isPlaying === aff.id ? "default" : "secondary"}
                        className={`rounded-full w-14 h-14 shadow-lg transition-transform active:scale-95 ${isPlaying === aff.id ? 'animate-pulse' : ''}`}
                        onClick={() => playAudio(aff.id)}
                      >
                        <Play className={`w-6 h-6 ${isPlaying === aff.id ? 'fill-current text-white' : 'text-primary fill-primary/20'}`} />
                      </Button>
                      
                      <div className="flex justify-between items-center w-full text-xs text-muted-foreground mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <span>{aff.playCount} plays</span>
                        <div className="flex gap-2 items-center">
                          {aff.source === "ai" && <Badge variant="outline" className="text-[10px] uppercase tracking-wider py-0 px-2 h-5">AI</Badge>}
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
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
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
