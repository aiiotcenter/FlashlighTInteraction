import { motion } from "framer-motion";
import { Flashlight, Play, RotateCcw } from "lucide-react";

export function LoadingOverlay({ onStart }: { onStart: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-8 rounded-2xl bg-background/80 backdrop-blur-xl"
    >
      <div className="relative flex h-48 w-48 items-center justify-center">
        {/* Radar rings */}
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            initial={{ scale: 0.4, opacity: 0.6 }}
            animate={{ scale: 1.4, opacity: 0 }}
            transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8, ease: "easeOut" }}
            className="absolute inset-0 rounded-full border"
            style={{ borderColor: "var(--neon-cyan)", boxShadow: "0 0 30px var(--neon-cyan)" }}
          />
        ))}
        {/* Radar sweep */}
        <div className="absolute inset-4 overflow-hidden rounded-full">
          <div
            className="animate-radar absolute inset-0 origin-center"
            style={{
              background:
                "conic-gradient(from 0deg, transparent 0deg, oklch(0.85 0.2 200 / 0.55) 60deg, transparent 90deg)",
            }}
          />
        </div>
        <div
          className="relative flex h-20 w-20 items-center justify-center rounded-full"
          style={{ background: "var(--gradient-neon)", boxShadow: "var(--shadow-neon-cyan)" }}
        >
          <Flashlight className="h-9 w-9 text-background" />
        </div>
      </div>
      <div className="text-center">
        <div className="font-display text-xs uppercase tracking-[0.5em] text-muted-foreground">
          System
        </div>
        <motion.h2
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="mt-2 font-display text-xl font-bold uppercase tracking-[0.25em] text-neon-cyan sm:text-2xl"
        >
          Connecting to Flashlight Tracking System
        </motion.h2>
        <p className="mt-3 max-w-md text-sm text-muted-foreground">
          Calibrating optical sensors. Point your flashlight toward the camera and prepare for launch.
        </p>
      </div>
      <motion.button
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2 }}
        onClick={onStart}
        className="font-display group flex flex-col items-center gap-2 text-[10px] uppercase tracking-[0.4em] text-muted-foreground hover:text-neon-cyan transition-colors"
      >
        <span className="animate-pulse">⌁ click for manual launch ⌁</span>
        <div className="h-px w-0 bg-neon-cyan transition-all group-hover:w-full" />
      </motion.button>
    </motion.div>
  );
}

export function PauseOverlay({ onResume }: { onResume: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-8 rounded-2xl bg-background/55 backdrop-blur-md"
    >
      <motion.h1
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="font-display text-5xl font-black uppercase tracking-[0.4em] text-neon-cyan sm:text-7xl"
      >
        Paused
      </motion.h1>
      <NeonButton onClick={onResume} icon={<Play className="h-4 w-4" />}>
        Resume Mission
      </NeonButton>
    </motion.div>
  );
}

export function GameOverOverlay({ score, onRestart }: { score: number; onRestart: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-6 overflow-hidden rounded-2xl bg-background/70 backdrop-blur-xl"
    >
      {/* glitch flash */}
      <motion.div
        initial={{ opacity: 0.7 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.6 }}
        className="absolute inset-0"
        style={{ background: "radial-gradient(circle at center, oklch(0.65 0.28 25 / 0.5), transparent 60%)" }}
      />
      <motion.div
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="text-center"
      >
        <div className="font-display text-xs uppercase tracking-[0.6em] text-muted-foreground">
          Mission
        </div>
        <h1
          className="mt-2 font-display text-5xl font-black uppercase tracking-[0.25em] sm:text-7xl"
          style={{ color: "var(--neon-red)", textShadow: "0 0 30px var(--neon-red)" }}
        >
          Failed
        </h1>
      </motion.div>
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="glass rounded-2xl px-8 py-5 text-center"
      >
        <div className="font-display text-[10px] uppercase tracking-[0.4em] text-muted-foreground">
          Final Score
        </div>
        <div className="font-display text-4xl font-extrabold text-neon-cyan sm:text-5xl">
          {score.toString().padStart(6, "0")}
        </div>
      </motion.div>
      <NeonButton onClick={onRestart} icon={<RotateCcw className="h-4 w-4" />}>
        Launch Again
      </NeonButton>
    </motion.div>
  );
}

function NeonButton({ children, icon, onClick }: { children: React.ReactNode; icon?: React.ReactNode; onClick: () => void }) {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className="group relative inline-flex items-center gap-3 rounded-full px-8 py-4 font-display text-sm font-bold uppercase tracking-[0.3em]"
      style={{
        background: "var(--gradient-neon)",
        color: "oklch(0.12 0.04 270)",
        boxShadow: "var(--shadow-neon-cyan)",
      }}
    >
      {icon}
      {children}
      <span
        className="pointer-events-none absolute inset-0 rounded-full opacity-0 transition-opacity group-hover:opacity-100"
        style={{ boxShadow: "0 0 50px oklch(0.72 0.27 350 / 0.7)" }}
      />
    </motion.button>
  );
}