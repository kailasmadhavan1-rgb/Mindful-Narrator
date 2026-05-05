import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Trash2, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { 
  useListLifeAreas, 
  getListLifeAreasQueryKey, 
  useCreateLifeArea, 
  useDeleteLifeArea 
} from "@workspace/api-client-react";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  icon: z.string().min(1, "Icon is required"),
  color: z.string().min(1, "Color is required"),
});

const PRESET_COLORS = [
  "#8b5cf6", "#d946ef", "#ec4899", "#f43f5e", 
  "#f97316", "#f59e0b", "#eab308", "#84cc16", 
  "#22c55e", "#10b981", "#14b8a6", "#06b6d4", 
  "#0ea5e9", "#3b82f6", "#6366f1"
];

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: lifeAreas, isLoading: loadingAreas } = useListLifeAreas();

  const createMutation = useCreateLifeArea({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListLifeAreasQueryKey() });
        form.reset({ name: "", icon: "", color: PRESET_COLORS[0] });
        toast({ title: "Life area created" });
      },
    },
  });

  const deleteMutation = useDeleteLifeArea({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListLifeAreasQueryKey() });
        toast({ title: "Life area deleted" });
      }
    }
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      icon: "✨",
      color: PRESET_COLORS[0],
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createMutation.mutate({
      data: {
        name: values.name,
        icon: values.icon,
        color: values.color,
      },
    });
  };

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <div className="space-y-2">
        <h1 className="text-3xl md:text-4xl font-serif text-primary/90">Settings & Life Areas</h1>
        <p className="text-muted-foreground">Manage the categories you use to organize your thoughts.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <Card className="bg-card/40 backdrop-blur-xl border-border/50 h-fit">
          <CardHeader>
            <CardTitle className="font-serif">Add Life Area</CardTitle>
            <CardDescription>Create a new category for your entries.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Career, Relationships" {...field} className="bg-background/50" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="icon"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Icon (Emoji)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. 💼, 💖" {...field} className="bg-background/50" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color</FormLabel>
                      <FormControl>
                        <div className="flex flex-wrap gap-2">
                          {PRESET_COLORS.map(color => (
                            <button
                              key={color}
                              type="button"
                              className={`w-8 h-8 rounded-full border-2 transition-all ${field.value === color ? 'border-primary scale-110' : 'border-transparent hover:scale-110'}`}
                              style={{ backgroundColor: color }}
                              onClick={() => field.onChange(color)}
                            />
                          ))}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" disabled={createMutation.isPending} className="w-full mt-4">
                  {createMutation.isPending ? "Creating..." : <><Plus className="w-4 h-4 mr-2" /> Create Area</>}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h3 className="text-xl font-serif">Existing Areas</h3>
          
          {loadingAreas ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full rounded-xl bg-card/50" />)}
            </div>
          ) : lifeAreas?.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground border border-dashed rounded-xl border-border/50 bg-card/20">
              No life areas created yet.
            </div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence>
                {lifeAreas?.map(area => (
                  <motion.div key={area.id} layout exit={{ opacity: 0, scale: 0.95 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <Card className="bg-card/30 backdrop-blur-sm border-border/40 group overflow-hidden relative">
                      <div 
                        className="absolute left-0 top-0 bottom-0 w-1 opacity-70"
                        style={{ backgroundColor: area.color }}
                      />
                      <CardContent className="p-4 flex items-center justify-between pl-6">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{area.icon}</span>
                          <span className="font-medium">{area.name}</span>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => deleteMutation.mutate({ id: area.id })}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
