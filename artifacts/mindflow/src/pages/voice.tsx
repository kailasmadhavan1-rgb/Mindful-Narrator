import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Mic, Square, Save, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { 
  useTranscribeVoice,
  useCreateGratitudeEntry,
  useCreateStory
} from "@workspace/api-client-react";
import { useVoiceRecorder } from "@workspace/integrations-openai-ai-react";

export default function Voice() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [transcribedText, setTranscribedText] = useState("");
  const [step, setStep] = useState<"record" | "transcribing" | "review">("record");
  
  const { isRecording, startRecording, stopRecording, recordingTime } = useVoiceRecorder();
  const transcribeMutation = useTranscribeVoice();
  
  const createGratitude = useCreateGratitudeEntry({
    mutation: {
      onSuccess: () => {
        toast({ title: "Saved as gratitude" });
        setLocation("/gratitude");
      }
    }
  });

  const createStory = useCreateStory({
    mutation: {
      onSuccess: () => {
        toast({ title: "Saved as story" });
        setLocation("/stories");
      }
    }
  });

  const handleRecordToggle = async () => {
    if (isRecording) {
      setStep("transcribing");
      const audioBlob = await stopRecording();
      if (audioBlob) {
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64data = (reader.result as string).split(',')[1];
          transcribeMutation.mutate(
            { data: { audio: base64data } },
            {
              onSuccess: (res) => {
                setTranscribedText(res.text);
                setStep("review");
              },
              onError: () => {
                toast({ title: "Transcription failed", variant: "destructive" });
                setStep("record");
              }
            }
          );
        };
      } else {
        setStep("record");
      }
    } else {
      startRecording();
    }
  };

  const reset = () => {
    setTranscribedText("");
    setStep("record");
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="h-full flex flex-col items-center justify-center min-h-[70vh] max-w-2xl mx-auto px-4">
      
      {step === "record" && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }} 
          animate={{ opacity: 1, scale: 1 }} 
          className="flex flex-col items-center text-center space-y-12 w-full"
        >
          <div className="space-y-4">
            <h1 className="text-4xl font-serif text-primary/90">Voice Journal</h1>
            <p className="text-muted-foreground text-lg">Speak your truth. Let your words flow naturally.</p>
          </div>

          <div className="relative">
            {isRecording && (
              <>
                <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping" style={{ animationDuration: '3s' }} />
                <div className="absolute inset-0 rounded-full bg-primary/10 animate-ping" style={{ animationDuration: '2s', animationDelay: '0.5s' }} />
              </>
            )}
            
            <Button
              onClick={handleRecordToggle}
              className={`relative z-10 w-32 h-32 rounded-full shadow-2xl transition-all duration-300 ${
                isRecording 
                  ? "bg-destructive hover:bg-destructive/90 glow" 
                  : "bg-primary hover:bg-primary/90 hover:scale-105"
              }`}
            >
              {isRecording ? <Square className="w-10 h-10 text-white fill-current" /> : <Mic className="w-12 h-12 text-white" />}
            </Button>
          </div>

          <div className="h-10 text-2xl font-mono text-primary/80">
            {isRecording ? formatTime(recordingTime) : "Tap to begin"}
          </div>
        </motion.div>
      )}

      {step === "transcribing" && (
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          className="flex flex-col items-center text-center space-y-8 w-full"
        >
          <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center glow mb-4">
            <div className="w-8 h-8 rounded-full bg-primary pulse-slow" />
          </div>
          <h2 className="text-2xl font-serif text-primary">Transcribing your thoughts...</h2>
          <p className="text-muted-foreground">Transforming voice into text.</p>
        </motion.div>
      )}

      {step === "review" && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="w-full space-y-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-serif text-primary">Review & Save</h2>
            <Button variant="ghost" size="sm" onClick={reset} className="text-muted-foreground hover:text-foreground">
              <RotateCcw className="w-4 h-4 mr-2" /> Discard
            </Button>
          </div>

          <Card className="bg-card/40 backdrop-blur-xl border-border/50 shadow-lg">
            <CardContent className="p-6">
              <Textarea 
                value={transcribedText}
                onChange={(e) => setTranscribedText(e.target.value)}
                className="min-h-[200px] resize-none bg-background/50 border-primary/10 focus-visible:ring-primary/30 text-lg leading-relaxed font-serif"
              />
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <Button 
              size="lg" 
              variant="secondary"
              className="rounded-2xl h-16 text-lg hover-elevate"
              disabled={createGratitude.isPending || createStory.isPending || !transcribedText.trim()}
              onClick={() => {
                createGratitude.mutate({
                  data: { content: transcribedText, source: "voice" }
                });
              }}
            >
              <Save className="w-5 h-5 mr-2" /> Save as Gratitude
            </Button>
            <Button 
              size="lg" 
              className="rounded-2xl h-16 text-lg hover-elevate shadow-lg"
              disabled={createGratitude.isPending || createStory.isPending || !transcribedText.trim()}
              onClick={() => {
                createStory.mutate({
                  data: { title: "Voice Note " + new Date().toLocaleDateString(), content: transcribedText, source: "voice" }
                });
              }}
            >
              <Save className="w-5 h-5 mr-2" /> Save as Story
            </Button>
          </div>
        </motion.div>
      )}

    </div>
  );
}
