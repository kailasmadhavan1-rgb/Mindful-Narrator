import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Square, SkipForward, ChevronRight, Sun, Wind, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { useListAffirmations } from "@workspace/api-client-react";

const HERO = "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=1200&q=80&auto=format&fit=crop";

interface VoiceProfile { id: number; name: string; status: string; }

/* ── Breathing patterns ─────────────────────────────────────── */
const PATTERNS = [
  {
    id: "box",
    label: "Box Breathing",
    icon: Wind,
    color: "#4285F4",
    bg: "#E8F0FE",
    desc: "4-4-4-4 — calm focus",
    phases: [
      { label: "Inhale",  dur: 4 },
      { label: "Hold",    dur: 4 },
      { label: "Exhale",  dur: 4 },
      { label: "Hold",    dur: 4 },
    ],
  },
  {
    id: "478",
    label: "4-7-8 Breath",
    icon: Zap,
    color: "#34A853",
    bg: "#E6F4EA",
    desc: "Inhale 4 · Hold 7 · Exhale 8 — deep relaxation",
    phases: [
      { label: "Inhale",  dur: 4 },
      { label: "Hold",    dur: 7 },
      { label: "Exhale",  dur: 8 },
    ],
  },
  {
    id: "simple",
    label: "Simple Breath",
    icon: Sun,
    color: "#EA4335",
    bg: "#FCE8E6",
    desc: "4-4 — gentle and easy",
    phases: [
      { label: "Inhale",  dur: 4 },
      { label: "Exhale",  dur: 4 },
    ],
  },
];

type Phase = { label: string; dur: number };
type Pattern = typeof PATTERNS[0];
type SessionState = "setup" | "running" | "breathing" | "done";

export default function Ritual() {
  const [sessionState, setSessionState]       = useState<SessionState>("setup");
  const [selectedPattern, setSelectedPattern] = useState<Pattern>(PATTERNS[0]);
  const [selectedProfileId, setSelectedProfileId] = useState<number | null>(null);
  const [currentIdx, setCurrentIdx]           = useState(0);
  const [breathPhaseIdx, setBreathPhaseIdx]   = useState(0);
  const [breathTick, setBreathTick]           = useState(0);
  const [sessionTime, setSessionTime]         = useState(0);
  const [breathCycles, setBreathCycles]       = useState(2); // breath cycles between affirmations

  const audioRef   = useRef<HTMLAudioElement | null>(null);
  const timerRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const breathRef  = useRef<ReturnType<typeof setInterval> | null>(null);

  const { data: affirmations, isLoading: loadingAff } = useListAffirmations();
  const { data: profiles,    isLoading: loadingProf } = useQuery<VoiceProfile[]>({
    queryKey: ["voice-profiles"],
    queryFn: () => fetch("/api/voice-bot/profiles").then(r => r.json()),
  });

  /* ── Session timer ──────────────────────────────────────────── */
  useEffect(() => {
    if (sessionState === "running" || sessionState === "breathing") {
      timerRef.current = setInterval(() => setSessionTime(t => t + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [sessionState]);

  /* ── Audio fetch ────────────────────────────────────────────── */
  const fetchAudio = useCallback(async (affId: number) => {
    const url = selectedProfileId
      ? `/api/voice-bot/profiles/${selectedProfileId}/affirmations/${affId}/audio`
      : `/api/affirmations/${affId}/audio`;
    const res = await fetch(url);
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  }, [selectedProfileId]);

  /* ── Play current affirmation ───────────────────────────────── */
  const playAffirmation = useCallback(async (idx: number) => {
    const aff = affirmations?.[idx];
    if (!aff) { setSessionState("done"); return; }
    setSessionState("running");
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }

    try {
      const objUrl = await fetchAudio(aff.id);
      const audio = new Audio(objUrl);
      audioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(objUrl);
        if (idx + 1 >= (affirmations?.length ?? 0)) {
          setSessionState("done");
        } else {
          startBreathing(idx);
        }
      };
      await audio.play();
    } catch { setSessionState("done"); }
  }, [affirmations, fetchAudio]);

  /* ── Breathing sequence ─────────────────────────────────────── */
  const startBreathing = useCallback((afterIdx: number) => {
    setSessionState("breathing");
    setBreathPhaseIdx(0);
    setBreathTick(0);

    const phases = selectedPattern.phases;
    let phaseI = 0;
    let tick   = 0;
    let cycle  = 0;

    breathRef.current = setInterval(() => {
      tick++;
      setBreathTick(tick);
      if (tick >= phases[phaseI].dur) {
        tick = 0;
        phaseI++;
        setBreathTick(0);
        if (phaseI >= phases.length) {
          phaseI = 0;
          cycle++;
          if (cycle >= breathCycles) {
            clearInterval(breathRef.current!);
            playAffirmation(afterIdx + 1);
          }
        }
        setBreathPhaseIdx(phaseI < phases.length ? phaseI : 0);
      }
    }, 1000);
  }, [selectedPattern, breathCycles, playAffirmation]);

  const logSession = useCallback(async (duration: number, played: number) => {
    try {
      await fetch("/api/progress/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ durationSeconds: duration, affirmationsPlayed: played }),
      });
    } catch { /* non-critical */ }
  }, []);

  const stopSession = () => {
    audioRef.current?.pause();
    if (breathRef.current)  clearInterval(breathRef.current);
    if (timerRef.current)   clearInterval(timerRef.current);
    setSessionState("setup");
    setCurrentIdx(0);
    setSessionTime(0);
  };

  const skip = () => {
    audioRef.current?.pause();
    if (breathRef.current) clearInterval(breathRef.current);
    const next = currentIdx + 1;
    if (next >= (affirmations?.length ?? 0)) { setSessionState("done"); return; }
    setCurrentIdx(next);
    playAffirmation(next);
  };

  const startSession = () => {
    setCurrentIdx(0);
    setSessionTime(0);
    playAffirmation(0);
  };

  /* log session to API when done */
  useEffect(() => {
    if (sessionState === "done" && sessionTime > 0) {
      logSession(sessionTime, currentIdx + 1);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionState]);

  const fmtTime = (s: number) => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
  const currentAff = affirmations?.[currentIdx];
  const phases = selectedPattern.phases;
  const currentPhase: Phase = phases[breathPhaseIdx] ?? phases[0];
  const phaseProgress = breathTick / currentPhase.dur;
  const isExpanding = currentPhase.label === "Inhale";
  const isHolding   = currentPhase.label === "Hold";

  /* ── SETUP SCREEN ───────────────────────────────────────────── */
  if (sessionState === "setup") return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Hero */}
      <div className="relative rounded-2xl overflow-hidden shadow-md" style={{ height: 200 }}>
        <img src={HERO} alt="morning ritual" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
        <div className="absolute bottom-0 left-0 p-6">
          <span className="text-xs font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mb-1 inline-block" style={{ background: "#FEF3CD", color: "#B06000" }}>Morning Ritual</span>
          <h1 className="text-white text-3xl font-extrabold leading-tight">Daily Mind Training</h1>
          <p className="text-white/75 text-sm">Affirmations + breathwork = powerful subconscious reprogramming.</p>
        </div>
      </div>

      {/* Voice selection */}
      <div className="g-card p-5 space-y-3">
        <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#4285F4" }}>Voice</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            onClick={() => setSelectedProfileId(null)}
            className={`p-4 rounded-2xl border-2 text-left transition-all ${selectedProfileId === null ? "border-[#4285F4]" : "border-border hover:border-muted-foreground"}`}
            style={selectedProfileId === null ? { background: "#E8F0FE" } : { background: "white" }}
          >
            <p className="font-bold text-sm text-foreground">🔊 Default AI Voice</p>
            <p className="text-xs text-muted-foreground mt-0.5">Nova — warm, professional TTS</p>
          </button>
          {loadingProf ? <Skeleton className="h-16 rounded-2xl" /> : profiles?.map(p => (
            <button
              key={p.id}
              onClick={() => setSelectedProfileId(p.id)}
              className={`p-4 rounded-2xl border-2 text-left transition-all ${selectedProfileId === p.id ? "border-[#34A853]" : "border-border hover:border-muted-foreground"}`}
              style={selectedProfileId === p.id ? { background: "#E6F4EA" } : { background: "white" }}
            >
              <p className="font-bold text-sm text-foreground">🎤 {p.name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Your cloned voice — deepest impact</p>
            </button>
          ))}
        </div>
      </div>

      {/* Breathing pattern */}
      <div className="g-card p-5 space-y-3">
        <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#EA4335" }}>Breathing Pattern</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {PATTERNS.map(p => {
            const Icon = p.icon;
            const active = selectedPattern.id === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setSelectedPattern(p)}
                className={`p-4 rounded-2xl border-2 text-left transition-all ${active ? "border-2" : "border-border hover:border-muted-foreground"}`}
                style={active ? { borderColor: p.color, background: p.bg } : { background: "white" }}
              >
                <Icon className="w-5 h-5 mb-2" style={{ color: p.color }} />
                <p className="font-bold text-sm text-foreground">{p.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{p.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Breath cycles between affirmations */}
        <div className="flex items-center gap-4 pt-2">
          <p className="text-sm font-semibold text-muted-foreground">Breath cycles between affirmations:</p>
          {[1, 2, 3].map(n => (
            <button
              key={n}
              onClick={() => setBreathCycles(n)}
              className={`w-9 h-9 rounded-full text-sm font-bold transition-all border-2 ${breathCycles === n ? "text-white border-transparent" : "border-border text-muted-foreground"}`}
              style={breathCycles === n ? { background: selectedPattern.color } : {}}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Affirmation preview */}
      <div className="g-card p-5 space-y-3">
        <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#34A853" }}>Session Preview</p>
        {loadingAff ? <Skeleton className="h-12" /> : (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              <span className="font-extrabold text-foreground text-lg">{affirmations?.length ?? 0}</span> affirmations in this session
            </p>
            <p className="text-xs text-muted-foreground">~{Math.ceil((affirmations?.length ?? 0) * (selectedPattern.phases.reduce((a,p) => a + p.dur, 0) * breathCycles + 15) / 60)} min estimated</p>
          </div>
        )}
        {!affirmations?.length && !loadingAff && (
          <p className="text-sm text-muted-foreground">No affirmations yet — add some in the Affirmations section first.</p>
        )}
      </div>

      {/* Start button */}
      <Button
        className="w-full h-14 rounded-2xl text-lg font-extrabold gap-3 shadow-md"
        style={{ background: "linear-gradient(135deg,#4285F4,#34A853)" }}
        disabled={!affirmations?.length || loadingAff}
        onClick={startSession}
      >
        <Sun className="w-6 h-6" />
        Begin Morning Ritual
        <ChevronRight className="w-5 h-5" />
      </Button>
    </div>
  );

  /* ── DONE SCREEN ────────────────────────────────────────────── */
  if (sessionState === "done") return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-8 max-w-lg mx-auto text-center">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200 }}>
        <div className="w-28 h-28 rounded-full flex items-center justify-center shadow-xl mx-auto" style={{ background: "linear-gradient(135deg,#4285F4,#34A853)" }}>
          <Sun className="w-14 h-14 text-white" />
        </div>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="space-y-3">
        <h2 className="text-3xl font-extrabold text-foreground">Ritual Complete!</h2>
        <p className="text-muted-foreground text-lg">You trained your subconscious for <span className="font-bold text-foreground">{fmtTime(sessionTime)}</span> today.</p>
        <p className="text-muted-foreground">Consistency is the key. Come back tomorrow.</p>
      </motion.div>
      <div className="flex gap-4">
        <Button variant="outline" className="rounded-xl font-bold" onClick={stopSession}>Back to Setup</Button>
        <Button className="rounded-xl font-bold" style={{ background: "#4285F4" }} onClick={startSession}>Play Again</Button>
      </div>
    </div>
  );

  /* ── ACTIVE / BREATHING SESSION ─────────────────────────────── */
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center"
      style={{ background: "linear-gradient(160deg,#0a0a1a 0%,#0d1a2e 50%,#0a1a0e 100%)" }}>

      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between p-5">
        <div className="flex items-center gap-3">
          <div className="text-white/60 text-sm font-mono">{fmtTime(sessionTime)}</div>
          <div className="h-4 w-px bg-white/20" />
          <div className="text-white/60 text-sm">{currentIdx + 1} / {affirmations?.length}</div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" className="text-white/60 hover:text-white hover:bg-white/10 rounded-full" onClick={skip}>
            <SkipForward className="w-4 h-4 mr-1" /> Skip
          </Button>
          <Button size="sm" variant="ghost" className="text-white/60 hover:text-white hover:bg-white/10 rounded-full" onClick={stopSession}>
            <Square className="w-4 h-4 mr-1" /> End
          </Button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-white/10">
        <div
          className="h-full transition-all duration-500"
          style={{
            width: `${((currentIdx) / (affirmations?.length ?? 1)) * 100}%`,
            background: "linear-gradient(90deg,#4285F4,#34A853)"
          }}
        />
      </div>

      {/* Main content */}
      <div className="flex flex-col items-center text-center px-8 max-w-2xl w-full gap-12">

        {/* Breathing orb */}
        <div className="relative flex items-center justify-center" style={{ width: 220, height: 220 }}>
          {/* outer glow rings */}
          <motion.div
            className="absolute rounded-full"
            style={{ background: `radial-gradient(circle,${selectedPattern.color}22,transparent)` }}
            animate={sessionState === "breathing"
              ? { width: isExpanding ? 220 : 140, height: isExpanding ? 220 : 140 }
              : { width: 160, height: 160 }
            }
            transition={{ duration: currentPhase.dur, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute rounded-full"
            style={{ background: `radial-gradient(circle,${selectedPattern.color}44,transparent)` }}
            animate={sessionState === "breathing"
              ? { width: isExpanding ? 180 : 110, height: isExpanding ? 180 : 110 }
              : { width: 130, height: 130 }
            }
            transition={{ duration: currentPhase.dur, ease: "easeInOut" }}
          />
          {/* core orb */}
          <motion.div
            className="relative z-10 rounded-full flex items-center justify-center"
            style={{ background: `radial-gradient(circle,${selectedPattern.color}cc,${selectedPattern.color}66)` }}
            animate={sessionState === "breathing"
              ? { width: isExpanding ? 140 : 90, height: isExpanding ? 140 : 90 }
              : { width: 110, height: 110 }
            }
            transition={{ duration: currentPhase.dur, ease: "easeInOut" }}
          >
            {sessionState === "breathing" ? (
              <span className="text-white font-extrabold text-sm">{currentPhase.label}</span>
            ) : (
              <Play className="w-10 h-10 text-white fill-white" />
            )}
          </motion.div>
        </div>

        {/* Affirmation text */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIdx}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.5 }}
            className="space-y-4"
          >
            {sessionState === "breathing" ? (
              <div className="space-y-2">
                <p className="text-white/40 text-xs font-bold uppercase tracking-widest">Breathe — next up</p>
                <p className="text-white/70 text-xl font-bold leading-relaxed">
                  "{currentAff?.text}"
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-white/50 text-xs font-bold uppercase tracking-widest">Now affirming</p>
                <p className="text-white text-2xl md:text-3xl font-extrabold leading-relaxed">
                  "{currentAff?.text}"
                </p>
                {currentAff?.lifeAreaName && (
                  <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: selectedPattern.bg + "33", color: selectedPattern.color }}>
                    {currentAff.lifeAreaName}
                  </span>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Breathing phase countdown */}
        {sessionState === "breathing" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2 w-full max-w-xs">
            <div className="flex justify-between text-white/40 text-xs font-mono mb-1">
              <span>{currentPhase.label}</span>
              <span>{currentPhase.dur - breathTick}s</span>
            </div>
            <div className="h-1 rounded-full bg-white/10 overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: selectedPattern.color }}
                animate={{ width: `${phaseProgress * 100}%` }}
                transition={{ duration: 0.9, ease: "linear" }}
              />
            </div>
            <div className="flex justify-center gap-4 mt-2">
              {phases.map((ph, i) => (
                <span key={i} className="text-xs font-semibold" style={{ color: i === breathPhaseIdx ? selectedPattern.color : "rgba(255,255,255,0.3)" }}>
                  {ph.label} {ph.dur}s
                </span>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
