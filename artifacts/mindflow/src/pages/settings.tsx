import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Trash2, Plus, Bell } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ReminderSettings } from "@/components/reminder-settings";
import {
  useListLifeAreas,
  getListLifeAreasQueryKey,
  useCreateLifeArea,
  useDeleteLifeArea,
} from "@workspace/api-client-react";

const HERO = "https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=1200&q=80&auto=format&fit=crop";

const PRESET_COLORS = [
  "#4285F4","#EA4335","#FBBC04","#34A853",
  "#8b5cf6","#d946ef","#f97316","#14b8a6",
  "#0ea5e9","#6366f1","#ec4899","#84cc16",
];

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  icon: z.string().min(1, "Icon is required"),
  color: z.string().min(1, "Color is required"),
});

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: lifeAreas, isLoading: loadingAreas } = useListLifeAreas();

  const createMutation = useCreateLifeArea({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListLifeAreasQueryKey() });
        form.reset({ name: "", icon: "✨", color: PRESET_COLORS[0] });
        toast({ title: "Life area created" });
      },
    },
  });

  const deleteMutation = useDeleteLifeArea({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListLifeAreasQueryKey() });
        toast({ title: "Life area deleted" });
      },
    },
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", icon: "✨", color: PRESET_COLORS[0] },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createMutation.mutate({ data: { name: values.name, icon: values.icon, color: values.color } });
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Section Hero */}
      <div className="relative rounded-2xl overflow-hidden shadow-md" style={{ height: 160 }}>
        <img src={HERO} alt="settings" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
        <div className="absolute bottom-0 left-0 p-5">
          <h1 className="text-white text-2xl font-extrabold leading-tight">Settings &amp; Life Areas</h1>
          <p className="text-white/75 text-sm">Manage the categories you use to organize your journey.</p>
        </div>
      </div>

      {/* Daily Reminder */}
      <Card className="bg-white border-border shadow-sm rounded-2xl">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ background: "#E8F0FE" }}>
              <Bell className="w-5 h-5" style={{ color: "#4285F4" }} />
            </div>
            <div>
              <CardTitle className="font-extrabold text-foreground">Daily Reminder</CardTitle>
              <CardDescription>Get a push notification every morning to start your ritual.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ReminderSettings />
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Add Form */}
        <Card className="bg-white border-border shadow-sm rounded-2xl h-fit">
          <CardHeader className="pb-2">
            <CardTitle className="font-extrabold text-foreground">Add Life Area</CardTitle>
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
                      <FormLabel className="font-semibold">Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Career, Relationships" {...field} className="bg-[#f8f9fa] border-border" />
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
                      <FormLabel className="font-semibold">Icon (Emoji)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. 💼, 💖" {...field} className="bg-[#f8f9fa] border-border" />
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
                      <FormLabel className="font-semibold">Color</FormLabel>
                      <FormControl>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {PRESET_COLORS.map(color => (
                            <button
                              key={color}
                              type="button"
                              onClick={() => field.onChange(color)}
                              className="w-8 h-8 rounded-full border-2 transition-all hover:scale-110"
                              style={{
                                backgroundColor: color,
                                borderColor: field.value === color ? "#202124" : "transparent",
                                transform: field.value === color ? "scale(1.15)" : "",
                              }}
                            />
                          ))}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="w-full rounded-full font-bold mt-2"
                  style={{ background: "#4285F4" }}
                >
                  {createMutation.isPending ? "Creating..." : <><Plus className="w-4 h-4 mr-2" />Create Area</>}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Existing Areas */}
        <div className="space-y-4">
          <h3 className="text-base font-extrabold text-foreground">Your Life Areas</h3>
          {loadingAreas ? (
            <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-14 w-full rounded-2xl" />)}</div>
          ) : lifeAreas?.length === 0 ? (
            <div className="text-center py-8 g-card text-muted-foreground text-sm">No life areas yet.</div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence>
                {lifeAreas?.map(area => (
                  <motion.div key={area.id} layout exit={{ opacity: 0, scale: 0.95 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <Card className="bg-white border-border shadow-sm rounded-2xl overflow-hidden group">
                      <div className="h-1 w-full" style={{ background: area.color }} />
                      <CardContent className="p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{area.icon}</span>
                          <span className="font-bold text-foreground">{area.name}</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="opacity-0 group-hover:opacity-100 h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => deleteMutation.mutate({ id: area.id })}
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
