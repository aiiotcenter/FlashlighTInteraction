import { motion, AnimatePresence } from "framer-motion";
import { Heart, Pause, Play, RotateCcw, Volume2, VolumeX, Wifi } from "lucide-react";
import type { ConnStatus } from "@/hooks/use-flashlight-game";
import { useSound } from "@/hooks/use-sound";

interface Props {
  score: number;
  lives: number;
  level: number;
  combo: number;
  status: ConnStatus;
  paused: boolean;
  onPause: () => void;
  onRestart: () => void;
}

const statusColor: Record<ConnStatus, string> = {
  connecting: "var(--neon-orange)",
  connected: "var(--neon-green)",
  reconnecting: "var(--neon-orange)",
  disconnected: "var(--neon-red)",
};
const statusLabel: Record<ConnStatus, string> = {
  connecting: "Connecting",
  connected: "Live",
  reconnecting: "Reconnecting",
  disconnected: "Offline",
};

export function HUD({ score, lives, level, combo, status, paused, onPause, onRestart }: Props) {
  const { muted, toggle } = useSound();

  return (
    <>
      {/* Top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-4 sm:p-6">
        {/* Score */}
        <div className="glass pointer-events-auto rounded-2xl px-4 py-2.5 sm:px-5 sm:py-3">
          <div className="font-display text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            Score
          </div>
          <motion.div
            key={score}
            initial={{ scale: 1.2, opacity: 0.6 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="font-display text-2xl font-extrabold text-neon-cyan sm:text-3xl"
          >
            {score.toString().padStart(6, "0")}
          </motion.div>
          <div className="mt-1 flex items-center gap-2 text-[10px] uppercase tracking-widest text-muted-foreground">
            <span>Lv {level}</span>
            <span className="h-1 w-16 overflow-hidden rounded-full bg-white/10">
              <span
                className="block h-full rounded-full"
                style={{
                  width: `${(level * 8) % 100}%`,
                  background: "var(--gradient-neon)",
                }}
              />
            </span>
          </div>
        </div>

        {/* Lives + status */}
        <div className="flex flex-col items-end gap-3">
          <div className="glass pointer-events-auto rounded-2xl px-4 py-2.5 sm:px-5 sm:py-3">
            <div className="font-display text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
              Lives
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              {Array.from({ length: 5 }).map((_, i) => {
                const active = i < lives;
                return (
                  <motion.div
                    key={i}
                    animate={active ? { scale: [1, 1.08, 1] } : { scale: 0.85, opacity: 0.3 }}
                    transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.2 }}
                  >
                    <Heart
                      className="h-5 w-5 sm:h-6 sm:w-6"
                      fill={active ? "currentColor" : "transparent"}
                      style={{
                        color: "var(--neon-pink)",
                        filter: active ? "drop-shadow(0 0 8px var(--neon-pink))" : "none",
                      }}
                    />
                  </motion.div>
                );
              })}
            </div>
          </div>
          <div className="glass pointer-events-auto flex items-center gap-2 rounded-full px-3 py-1.5">
            <span className="relative flex h-2.5 w-2.5">
              <span
                className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-70"
                style={{ backgroundColor: statusColor[status] }}
              />
              <span
                className="relative inline-flex h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: statusColor[status], boxShadow: `0 0 10px ${statusColor[status]}` }}
              />
            </span>
            <Wifi className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="font-display text-[10px] uppercase tracking-[0.2em] text-foreground/80">
              {statusLabel[status]}
            </span>
          </div>
        </div>
      </div>

      {/* Combo flash */}
      <AnimatePresence>
        {combo > 1 && (
          <motion.div
            key={combo}
            initial={{ opacity: 0, y: -10, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 1.4 }}
            transition={{ duration: 0.4 }}
            className="pointer-events-none absolute left-1/2 top-20 z-20 -translate-x-1/2"
          >
            <div className="font-display text-3xl font-black uppercase tracking-widest text-neon-gold sm:text-4xl">
              x{combo} Combo!
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom controls */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-center gap-3 p-4 sm:p-6">
        <NeonIconButton onClick={onPause} label={paused ? "Resume" : "Pause"}>
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </NeonIconButton>
        <NeonIconButton onClick={onRestart} label="Restart">
          <RotateCcw className="h-4 w-4" />
        </NeonIconButton>
        <NeonIconButton onClick={toggle} label={muted ? "Unmute" : "Mute"}>
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </NeonIconButton>
      </div>
    </>
  );
}

function NeonIconButton({ children, label, onClick }: { children: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <motion.button
      whileHover={{ scale: 1.05, boxShadow: "0 0 24px var(--neon-cyan)" }}
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className="glass pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/10 px-5 py-2.5 font-display text-xs uppercase tracking-[0.25em] text-foreground/90 transition-colors hover:text-neon-cyan"
    >
      {children}
      <span>{label}</span>
    </motion.button>
  );
}
