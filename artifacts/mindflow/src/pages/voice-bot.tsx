import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, Square, Play, Pause, Trash2, Plus, Bot, Sparkles, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useListAffirmations } from "@workspace/api-client-react";
import { useVoiceRecorder } from "@workspace/integrations-openai-ai-react";

const HERO = "https://images.unsplash.com/photo-1516321497487-e288fb19713f?w=1200&q=80&auto=format&fit=crop";

interface VoiceProfile {
  id: number;
  name: string;
  elevenLabsVoiceId: string;
  status: string;
  createdAt: string;
}

const STEPS = [
  { n: 1, color: "#4285F4", label: "Record your voice", desc: "Record 3–5 clear samples (10–30 sec each) of yourself speaking naturally." },
  { n: 2, color: "#EA4335", label: "Clone it", desc: "We send your samples to ElevenLabs AI to create your personal voice model." },
  { n: 3, color: "#34A853", label: "Hear yourself", desc: "All your affirmations are now spoken back in your own voice — for deep subconscious impact." },
];

export default function VoiceBot() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [samples, setSamples] = useState<{ blob: Blob; b64: string; dur: number }[]>([]);
  const [recordingStep, setRecordingStep] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<VoiceProfile | null>(null);
  const [playingId, setPlayingId] = useState<number | null>(null);
  const [customText, setCustomText] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const { isRecording, startRecording, stopRecording, recordingTime } = useVoiceRecorder();

  /* ─── API queries ──────────────────────────────────────────── */
  const { data: profiles, isLoading: loadingProfiles } = useQuery<VoiceProfile[]>({
    queryKey: ["voice-profiles"],
    queryFn: () => fetch("/api/voice-bot/profiles").then(r => r.json()),
  });

  const { data: affirmations, isLoading: loadingAffirmations } = useListAffirmations();

  const cloneMutation = useMutation({
    mutationFn: async (payload: { name: string; samples: string[] }) => {
      const res = await fetch("/api/voice-bot/clone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error); }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["voice-profiles"] });
      setSamples([]);
      setName("");
      toast({ title: "Voice bot created!", description: "Your personal voice is ready for affirmations." });
    },
    onError: (err: Error) => {
      toast({ title: "Clone failed", description: err.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await fetch(`/api/voice-bot/profiles/${id}`, { method: "DELETE" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["voice-profiles"] });
      if (selectedProfile && profiles?.find(p => p.id === selectedProfile.id) === undefined) {
        setSelectedProfile(null);
      }
      toast({ title: "Voice profile deleted" });
    },
  });

  /* ─── Recording logic ──────────────────────────────────────── */
  const handleRecord = async () => {
    if (isRecording) {
      const blob = await stopRecording();
      if (blob) {
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
          const b64 = (reader.result as string).split(",")[1];
          setSamples(prev => [...prev, { blob, b64, dur: recordingTime }]);
          toast({ title: `Sample ${samples.length + 1} recorded ✓` });
        };
      }
      setRecordingStep(false);
    } else {
      setRecordingStep(true);
      startRecording();
    }
  };

  const removeSample = (i: number) => setSamples(prev => prev.filter((_, idx) => idx !== i));

  /* ─── Playback logic ───────────────────────────────────────── */
  const playAffirmation = async (profileId: number, affirmationId: number) => {
    const key = affirmationId;
    if (playingId === key && audioRef.current) {
      audioRef.current.pause();
      setPlayingId(null);
      return;
    }
    if (audioRef.current) audioRef.current.pause();
    setPlayingId(key);
    try {
      const res = await fetch(`/api/voice-bot/profiles/${profileId}/affirmations/${affirmationId}/audio`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => { setPlayingId(null); URL.revokeObjectURL(url); };
      await audio.play();
    } catch { setPlayingId(null); }
  };

  const speakCustom = async () => {
    if (!selectedProfile || !customText.trim()) return;
    try {
      const res = await fetch(`/api/voice-bot/profiles/${selectedProfile.id}/speak`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: customText }),
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      if (audioRef.current) audioRef.current.pause();
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => URL.revokeObjectURL(url);
      await audio.play();
    } catch {
      toast({ title: "Playback failed", variant: "destructive" });
    }
  };

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Hero */}
      <div className="relative rounded-2xl overflow-hidden shadow-md" style={{ height: 190 }}>
        <img src={HERO} alt="voice bot" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />
        <div className="absolute bottom-0 left-0 p-5">
          <span className="text-xs font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mb-1 inline-block" style={{ background: "#E8F0FE", color: "#4285F4" }}>Voice Bot</span>
          <h1 className="text-white text-2xl font-extrabold leading-tight">Your Voice, Your Affirmations</h1>
          <p className="text-white/75 text-sm">Clone your voice so affirmations speak directly from you — the most powerful way to reprogram your subconscious.</p>
        </div>
      </div>

      {/* How it works */}
      <div className="g-card p-5">
        <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: "#4285F4" }}>How It Works</p>
        <div className="grid md:grid-cols-3 gap-4">
          {STEPS.map(s => (
            <div key={s.n} className="flex gap-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-white font-extrabold text-sm" style={{ background: s.color }}>
                {s.n}
              </div>
              <div>
                <p className="font-bold text-sm text-foreground">{s.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* ── Create Voice Bot ─────────────────────────────────── */}
        <div className="g-card p-5 space-y-4">
          <h2 className="font-extrabold text-base text-foreground flex items-center gap-2">
            <Bot className="w-5 h-5" style={{ color: "#4285F4" }} />
            Create Your Voice Bot
          </h2>

          <input
            type="text"
            placeholder="Give your voice bot a name (e.g. My Inner Voice)"
            value={name}
            onChange={e => setName(e.target.value)}
            className="w-full rounded-xl border border-border bg-[#f8f9fa] px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4285F4]"
          />

          {/* Samples */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Voice Samples ({samples.length}/5)</p>
            <AnimatePresence>
              {samples.map((s, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex items-center justify-between px-3 py-2 rounded-xl text-sm font-semibold"
                  style={{ background: "#E8F0FE", color: "#4285F4" }}
                >
                  <span>Sample {i + 1} — {formatTime(s.dur)}</span>
                  <button onClick={() => removeSample(i)} className="hover:text-red-500 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Record button */}
          {samples.length < 5 && (
            <div className="flex flex-col items-center gap-3 py-4">
              <div className="relative">
                {isRecording && (
                  <>
                    <div className="absolute inset-[-14px] rounded-full animate-ping opacity-20" style={{ background: "#EA4335", animationDuration: "2s" }} />
                    <div className="absolute inset-[-7px] rounded-full animate-ping opacity-25" style={{ background: "#EA4335", animationDuration: "1.4s", animationDelay: "0.3s" }} />
                  </>
                )}
                <button
                  onClick={handleRecord}
                  className={`relative z-10 w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95 ${isRecording ? "pulse-rec" : "hover:scale-105"}`}
                  style={{ background: isRecording ? "#EA4335" : "#4285F4" }}
                >
                  {isRecording
                    ? <Square className="w-6 h-6 text-white fill-white" />
                    : <Mic className="w-7 h-7 text-white" />
                  }
                </button>
              </div>
              <p className="text-sm font-bold" style={{ color: isRecording ? "#EA4335" : "#4285F4" }}>
                {isRecording ? `Recording… ${formatTime(recordingTime)}` : `Record Sample ${samples.length + 1}`}
              </p>
              <p className="text-xs text-muted-foreground">Speak naturally for 10–30 seconds per sample</p>
            </div>
          )}

          {/* Clone button */}
          <Button
            className="w-full rounded-xl font-bold gap-2"
            style={{ background: samples.length >= 1 && name ? "#34A853" : undefined }}
            disabled={samples.length < 1 || !name.trim() || cloneMutation.isPending}
            onClick={() => cloneMutation.mutate({ name, samples: samples.map(s => s.b64) })}
          >
            <Sparkles className="w-4 h-4" />
            {cloneMutation.isPending ? "Cloning your voice…" : `Clone Voice${samples.length ? ` (${samples.length} sample${samples.length > 1 ? "s" : ""})` : ""}`}
          </Button>
          {samples.length < 3 && samples.length > 0 && (
            <p className="text-xs text-center text-muted-foreground">More samples = better quality. Aim for 3–5.</p>
          )}
        </div>

        {/* ── Your Voice Bots ──────────────────────────────────── */}
        <div className="space-y-4">
          <h2 className="font-extrabold text-base text-foreground flex items-center gap-2">
            <Volume2 className="w-5 h-5" style={{ color: "#34A853" }} />
            Your Voice Bots
          </h2>

          {loadingProfiles ? (
            <div className="space-y-3">{[1,2].map(i => <Skeleton key={i} className="h-16 w-full rounded-2xl" />)}</div>
          ) : !profiles?.length ? (
            <div className="g-card p-8 text-center text-muted-foreground text-sm">
              <Bot className="w-10 h-10 mx-auto mb-2 opacity-20" />
              No voice bots yet. Create your first one!
            </div>
          ) : (
            <div className="space-y-3">
              {profiles.map(profile => (
                <div
                  key={profile.id}
                  onClick={() => setSelectedProfile(selectedProfile?.id === profile.id ? null : profile)}
                  className={`g-card p-4 cursor-pointer transition-all border-2 ${selectedProfile?.id === profile.id ? "border-[#4285F4]" : "border-transparent"}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-extrabold" style={{ background: "linear-gradient(135deg,#4285F4,#34A853)" }}>
                        {profile.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-bold text-sm text-foreground">{profile.name}</p>
                        <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: "#E6F4EA", color: "#34A853" }}>
                          {profile.status}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={e => { e.stopPropagation(); deleteMutation.mutate(profile.id); }}
                      className="text-muted-foreground hover:text-destructive transition-colors p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Affirmations in your voice ────────────────────────── */}
      {selectedProfile && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="g-card p-5" style={{ background: "linear-gradient(135deg,#E8F0FE,#E6F4EA)" }}>
            <p className="text-sm font-extrabold mb-1 text-foreground">
              Speaking as: <span style={{ color: "#4285F4" }}>{selectedProfile.name}</span>
            </p>
            <p className="text-xs text-muted-foreground">All affirmations below will play in your cloned voice.</p>

            {/* Custom text tester */}
            <div className="mt-4 flex gap-2">
              <input
                type="text"
                placeholder="Type any text to hear it in your voice…"
                value={customText}
                onChange={e => setCustomText(e.target.value)}
                className="flex-1 rounded-xl border border-border bg-white px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4285F4]"
              />
              <Button
                onClick={speakCustom}
                disabled={!customText.trim()}
                className="rounded-xl font-bold"
                style={{ background: "#4285F4" }}
              >
                <Play className="w-4 h-4 mr-1 fill-white" /> Play
              </Button>
            </div>
          </div>

          <h3 className="font-extrabold text-base text-foreground">Play Affirmations in Your Voice</h3>

          {loadingAffirmations ? (
            <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)}</div>
          ) : !affirmations?.length ? (
            <div className="g-card p-6 text-center text-muted-foreground text-sm">No affirmations yet. Add some in the Affirmations section first.</div>
          ) : (
            <div className="grid md:grid-cols-2 gap-3">
              {affirmations.map((aff, idx) => {
                const colors = [
                  { bg: "#E8F0FE", text: "#4285F4" },
                  { bg: "#FCE8E6", text: "#EA4335" },
                  { bg: "#FEF3CD", text: "#B06000" },
                  { bg: "#E6F4EA", text: "#34A853" },
                ];
                const c = colors[idx % colors.length];
                const playing = playingId === aff.id;
                return (
                  <div key={aff.id} className="g-card p-4 flex items-center gap-3">
                    <button
                      onClick={() => playAffirmation(selectedProfile.id, aff.id)}
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-95 ${playing ? "pulse-rec" : "hover:scale-105"}`}
                      style={{ background: c.bg, border: `2px solid ${c.text}` }}
                    >
                      {playing
                        ? <Pause className="w-4 h-4" style={{ color: c.text }} />
                        : <Play className="w-4 h-4 fill-current" style={{ color: c.text }} />
                      }
                    </button>
                    <p className="text-sm font-semibold text-foreground leading-snug flex-1">"{aff.text}"</p>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
