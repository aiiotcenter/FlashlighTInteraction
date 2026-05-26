import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SpaceBackground } from "@/components/game/SpaceBackground";
import { GameCanvas, type GameCanvasHandle, type GameStats, type GameState } from "@/components/game/GameCanvas";
import { HUD } from "@/components/game/HUD";
import { GameOverOverlay, LoadingOverlay, PauseOverlay } from "@/components/game/Overlays";
import { useFlashlightGame } from "@/hooks/use-flashlight-game";
import { sound } from "@/lib/sound";

export const Route = createFileRoute("/")({
  component: FlashlightPilot,
});

function FlashlightPilot() {
  const [localState, setLocalState] = useState<GameState>("loading");
  const [wrapEl, setWrapEl] = useState<HTMLDivElement | null>(null);
  const [shake, setShake] = useState(0);
  const gameRef = useRef<GameCanvasHandle>(null);

  const { status, gameState: serverState, posRef, sendCommand } = useFlashlightGame({
    url: import.meta.env.VITE_FLASHLIGHT_WS_URL as string | undefined,
    targetEl: wrapEl,
  });

  // Derived state: prioritize server state if connected, otherwise use local state
  const currentState: GameState = serverState?.status || localState;
  
  const currentStats: GameStats = {
    score: serverState?.score || 0,
    lives: serverState?.lives || 0,
    level: serverState?.level || 1,
    combo: 0,
  };

  // Cinematic loading fallback
  useEffect(() => {
    if (localState === "loading") {
      const t = setTimeout(() => setLocalState("playing"), 2500);
      return () => clearTimeout(t);
    }
  }, [localState]);

  const handleShake = () => setShake((n) => n + 1);

  const handlePause = () => {
    sound.resume();
    sound.play("click");
    if (status === "connected") {
      if (currentState === "playing") sendCommand("pause");
      else if (currentState === "paused") sendCommand("resume");
    } else {
      setLocalState(s => s === "playing" ? "paused" : s === "paused" ? "playing" : s);
    }
  };

  const handleRestart = () => {
    sound.resume();
    sound.play("click");
    if (status === "connected") {
      sendCommand("restart");
    } else {
      gameRef.current?.reset();
      setLocalState("playing");
    }
    sound.startEngine();
  };

  useEffect(() => {
    if (currentState === "playing") {
      sound.resume();
      sound.startEngine();
    } else {
      sound.stopEngine();
    }
  }, [currentState]);

  useEffect(() => {
    const unlock = () => sound.resume();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const lastLivesRef = useRef(currentStats.lives);
  useEffect(() => {
    if (currentStats.lives < lastLivesRef.current) {
      handleShake();
      sound.play("hit");
      sound.play("explosion");
    }
    lastLivesRef.current = currentStats.lives;
  }, [currentStats.lives]);

  return (
    <main className="relative h-screen w-screen overflow-hidden text-foreground">
      <SpaceBackground />
      <header className="pointer-events-none absolute inset-x-0 top-1/2 z-0 hidden -translate-y-1/2 select-none text-center opacity-[0.04] xl:block">
        <h1 className="font-display text-[14rem] font-black uppercase tracking-tighter">
          Flashlight Pilot
        </h1>
      </header>

      <div className="relative z-10 flex h-full w-full items-center justify-center p-3 sm:p-6 lg:p-10">
        <motion.div
          key={shake}
          animate={shake > 0 ? { x: [0, -8, 6, -4, 3, 0], y: [0, 4, -3, 2, -1, 0] } : {}}
          transition={{ duration: 0.35 }}
          className="relative h-full max-h-[900px] w-full max-w-[1100px]"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-4 rounded-[2rem] opacity-70 blur-2xl"
            style={{ background: "var(--gradient-neon)", opacity: 0.25 }}
          />
          <div
            ref={setWrapEl}
            className="glass canvas-frame scanline relative h-full w-full overflow-hidden rounded-2xl"
          >
            <GameCanvas
              ref={gameRef}
              posRef={posRef}
              state={currentState}
              serverState={serverState}
              onGameOver={() => setLocalState("gameover")}
              onShake={handleShake}
            />
            <HUD
              score={currentStats.score}
              lives={currentStats.lives}
              level={currentStats.level}
              combo={currentStats.combo}
              status={status}
              paused={currentState === "paused"}
              onPause={handlePause}
              onRestart={handleRestart}
            />
            <AnimatePresence>
              {currentState === "loading" && <LoadingOverlay key="loading" onStart={() => setLocalState("playing")} />}
              {currentState === "paused" && <PauseOverlay key="paused" onResume={handlePause} />}
              {currentState === "gameover" && (
                <GameOverOverlay key="gameover" score={currentStats.score} onRestart={handleRestart} />
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      <div className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 sm:top-5">
        <div className="font-display text-[10px] uppercase tracking-[0.5em] text-muted-foreground">
          ✦ Flashlight Pilot ✦
        </div>
      </div>
    </main>
  );
}
