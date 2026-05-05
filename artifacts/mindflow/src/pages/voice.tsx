import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Mic, Square, Save, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  useTranscribeVoice,
  useCreateGratitudeEntry,
  useCreateStory,
} from "@workspace/api-client-react";
import { useVoiceRecorder } from "@workspace/integrations-openai-ai-react";

const HERO = "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=1200&q=80&auto=format&fit=crop";

export default function Voice() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [transcribedText, setTranscribedText] = useState("");
  const [step, setStep] = useState<"record" | "transcribing" | "review">("record");

  const { isRecording, startRecording, stopRecording, recordingTime } = useVoiceRecorder();
  const transcribeMutation = useTranscribeVoice();

  const createGratitude = useCreateGratitudeEntry({
    mutation: { onSuccess: () => { toast({ title: "Saved as gratitude" }); setLocation("/gratitude"); } },
  });
  const createStory = useCreateStory({
    mutation: { onSuccess: () => { toast({ title: "Saved as story" }); setLocation("/stories"); } },
  });

  const handleRecordToggle = async () => {
    if (isRecording) {
      setStep("transcribing");
      const audioBlob = await stopRecording();
      if (audioBlob) {
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64data = (reader.result as string).split(",")[1];
          transcribeMutation.mutate(
            { data: { audio: base64data } },
            {
              onSuccess: (res) => { setTranscribedText(res.text); setStep("review"); },
              onError: () => { toast({ title: "Transcription failed", variant: "destructive" }); setStep("record"); },
            }
          );
        };
      } else setStep("record");
    } else {
      startRecording();
    }
  };

  const reset = () => { setTranscribedText(""); setStep("record"); };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Section Hero */}
      <div className="relative rounded-2xl overflow-hidden shadow-md" style={{ height: 180 }}>
        <img src={HERO} alt="voice recording" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        <div className="absolute bottom-0 left-0 p-5">
          <span className="text-xs font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mb-1 inline-block" style={{ background: "#E8F0FE", color: "#4285F4" }}>Voice</span>
          <h1 className="text-white text-2xl font-extrabold leading-tight">Voice Journal</h1>
          <p className="text-white/75 text-sm">Speak your truth. Let your words flow naturally.</p>
        </div>
      </div>

      {step === "record" && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="g-card flex flex-col items-center text-center py-14 px-8 space-y-10"
        >
          <div className="relative">
            {isRecording && (
              <>
                <div className="absolute inset-[-20px] rounded-full animate-ping opacity-20" style={{ background: "#4285F4", animationDuration: "2.5s" }} />
                <div className="absolute inset-[-10px] rounded-full animate-ping opacity-30" style={{ background: "#4285F4", animationDuration: "1.8s", animationDelay: "0.4s" }} />
              </>
            )}
            <button
              onClick={handleRecordToggle}
              className={`relative z-10 w-28 h-28 rounded-full flex items-center justify-center shadow-xl transition-all duration-300 active:scale-95 ${isRecording ? "pulse-rec" : "hover:scale-105"}`}
              style={{ background: isRecording ? "#EA4335" : "#4285F4" }}
            >
              {isRecording
                ? <Square className="w-10 h-10 text-white fill-white" />
                : <Mic className="w-12 h-12 text-white" />
              }
            </button>
          </div>

          <div className="text-3xl font-mono font-bold" style={{ color: "#4285F4" }}>
            {isRecording ? formatTime(recordingTime) : "Tap to begin"}
          </div>

          {!isRecording && (
            <p className="text-muted-foreground text-sm max-w-xs">
              Press the button, speak freely, and your words will be transcribed automatically.
            </p>
          )}
        </motion.div>
      )}

      {step === "transcribing" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="g-card flex flex-col items-center text-center py-14 space-y-6"
        >
          <div className="w-16 h-16 rounded-full flex items-center justify-center pulse-rec" style={{ background: "#E8F0FE" }}>
            <div className="w-6 h-6 rounded-full" style={{ background: "#4285F4" }} />
          </div>
          <p className="text-xl font-bold text-foreground">Transcribing your thoughts...</p>
          <p className="text-muted-foreground text-sm">Transforming voice into text.</p>
        </motion.div>
      )}

      {step === "review" && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-foreground">Review &amp; Save</h2>
            <Button variant="ghost" size="sm" onClick={reset} className="text-muted-foreground gap-2">
              <RotateCcw className="w-4 h-4" /> Discard
            </Button>
          </div>

          <div className="g-card p-5">
            <Textarea
              value={transcribedText}
              onChange={(e) => setTranscribedText(e.target.value)}
              className="min-h-[160px] resize-none border-none shadow-none bg-[#f8f9fa] focus-visible:ring-0 text-base font-medium leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Button
              size="lg"
              onClick={() => createGratitude.mutate({ data: { content: transcribedText, source: "voice" } })}
              disabled={createGratitude.isPending || createStory.isPending || !transcribedText.trim()}
              className="rounded-2xl h-14 font-bold gap-2"
              style={{ background: "#FCE8E6", color: "#EA4335" }}
            >
              <Save className="w-4 h-4" /> Save as Gratitude
            </Button>
            <Button
              size="lg"
              onClick={() => createStory.mutate({ data: { title: "Voice Note " + new Date().toLocaleDateString(), content: transcribedText, source: "voice" } })}
              disabled={createGratitude.isPending || createStory.isPending || !transcribedText.trim()}
              className="rounded-2xl h-14 font-bold gap-2"
              style={{ background: "#4285F4" }}
            >
              <Save className="w-4 h-4" /> Save as Story
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
