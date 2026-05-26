import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { PlanePos, GameStateData, GameObject } from "@/hooks/use-flashlight-game";
import { sound } from "@/lib/sound";

export type GameState = "loading" | "playing" | "paused" | "gameover";

export interface GameStats {
  score: number;
  lives: number;
  level: number;
  combo: number;
}

export interface GameCanvasHandle {
  reset: () => void;
}

interface Props {
  posRef: React.MutableRefObject<PlanePos>;
  state: GameState;
  serverState: GameStateData | null;
  onGameOver: () => void;
  onShake: () => void;
}

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; }

export const GameCanvas = forwardRef<GameCanvasHandle, Props>(function GameCanvas(
  { posRef, state, serverState, onGameOver, onShake },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Store server state in a ref to avoid re-running the main loop effect on every WebSocket message
  const serverStateRef = useRef<GameStateData | null>(null);
  useEffect(() => {
    serverStateRef.current = serverState;
  }, [serverState]);

  const particles = useRef<Particle[]>([]);
  
  // Interpolation targets for smooth rendering
  const renderObjects = useRef({
    bombs: [] as GameObject[],
    stars: [] as GameObject[],
    player: { x: 0.5, y: 0.85 }
  });

  useImperativeHandle(ref, () => ({
    reset: () => {
      particles.current = [];
      sound.setEngineIntensity(0.4);
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let raf = 0;
    let last = performance.now();

    const trail = (x: number, y: number) => {
      particles.current.push({
        x, y, vx: (Math.random() - 0.5) * 30, vy: 60 + Math.random() * 60,
        life: 0, max: 0.5, color: "rgba(120,230,255,1)", size: 1.5 + Math.random() * 1.5,
      });
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      ctx.clearRect(0, 0, w, h);

      // Smooth Interpolation Logic
      const sState = serverStateRef.current;
      if (sState) {
        // Interpolate Player
        renderObjects.current.player.x += (sState.player.x - renderObjects.current.player.x) * 0.2;
        renderObjects.current.player.y += (sState.player.y - renderObjects.current.player.y) * 0.2;

        // Sync Bombs/Stars (simple sync, could be more advanced interpolation)
        renderObjects.current.bombs = sState.bombs;
        renderObjects.current.stars = sState.stars;
      } else {
        // Fallback to posRef (mouse/touch)
        renderObjects.current.player.x += (posRef.current.x - renderObjects.current.player.x) * 0.2;
        renderObjects.current.player.y += (posRef.current.y - renderObjects.current.player.y) * 0.2;
      }

      const px = renderObjects.current.player.x * w;
      const py = renderObjects.current.player.y * h;

      if (stateRef.current === "playing") {
        trail(px - 6, py + 12);
        trail(px + 6, py + 12);
      }

      // Update particles
      for (let i = particles.current.length - 1; i >= 0; i--) {
        const p = particles.current[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96; p.vy *= 0.96;
        if (p.life >= p.max) particles.current.splice(i, 1);
      }

      // DRAW PARTICLES
      for (const p of particles.current) {
        const a = 1 - p.life / p.max;
        ctx.globalAlpha = Math.max(0, a);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;

      // DRAW OBJECTS
      const currentRender = renderObjects.current;
      
      // Chakra Orbs (Collectibles)
      for (const s of currentRender.stars) {
        ctx.save();
        ctx.translate(s.x * w, s.y * h);
        ctx.rotate(now / 400 + s.rot); // Constant rotation for energy feel
        
        const r = 14; // Base radius
        const pulse = 0.8 + 0.2 * Math.sin(now / 200);
        
        // 1. Outer Energy Glow
        ctx.shadowColor = "rgba(0, 255, 255, 0.8)";
        ctx.shadowBlur = 20 * pulse;

        // 2. Swirling Chakra Rings
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI) / 1.5 + now / 600);
          ctx.strokeStyle = `rgba(100, 240, 255, ${0.4 + i * 0.2})`;
          
          ctx.beginPath();
          ctx.ellipse(0, 0, r * pulse, r * (0.3 + i * 0.2), 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 3. Core Energy
        const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
        grad.addColorStop(0, "rgba(255, 255, 255, 1)");
        grad.addColorStop(0.4, "rgba(150, 240, 255, 0.9)");
        grad.addColorStop(1, "rgba(0, 150, 255, 0.2)");
        
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.7 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // 4. Floating Particles (Subtle)
        ctx.fillStyle = "white";
        for (let j = 0; j < 4; j++) {
          const angle = (now / 300) + (j * Math.PI / 2);
          const dist = r * 0.8;
          ctx.beginPath();
          ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Bombs (Sharingan)
      for (const b of currentRender.bombs) {
        ctx.save();
        ctx.translate(b.x * w, b.y * h);
        const pulse = 0.9 + 0.1 * Math.sin(now / 150);
        const r = 18 * pulse; // Dynamic radius for pulsing effect

        // 1. Red Outer Glow
        ctx.shadowColor = "rgba(255, 0, 0, 0.8)";
        ctx.shadowBlur = 15;
        
        // 2. Iris (Red Base)
        ctx.fillStyle = "#cc0000";
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        // 3. Black Ring (Internal)
        ctx.strokeStyle = "black";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
        ctx.stroke();

        // 4. Tomoe (The three comma-like shapes)
        ctx.fillStyle = "black";
        ctx.save();
        ctx.rotate(now / 1000); // Slowly rotate the Sharingan
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI * 2) / 3);
          // Position the Tomoe on the ring
          ctx.translate(0, -r * 0.65);
          
          // Draw the Tomoe shape (a circle with a tail)
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.15, 0, Math.PI * 2);
          ctx.fill();
          
          // Tail
          ctx.beginPath();
          ctx.moveTo(r * 0.15, 0);
          ctx.quadraticCurveTo(r * 0.15, r * 0.25, 0, r * 0.25);
          ctx.lineWidth = r * 0.12;
          ctx.stroke();
          
          ctx.restore();
        }
        ctx.restore();

        // 5. Pupil (Center)
        ctx.fillStyle = "black";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.15, 0, Math.PI * 2);
        ctx.fill();

        // 6. Highlight (Reflection)
        ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
        ctx.beginPath();
        ctx.ellipse(-r * 0.3, -r * 0.3, r * 0.15, r * 0.1, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // Draw Plane
      const isInvuln = sState?.invulnerable;
      const blink = isInvuln && Math.floor(now / 100) % 2 === 0;
      if (!blink) {
        drawPlane(ctx, px, py, 0, now);
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [posRef]);

  return (
    <canvas
      ref={canvasRef}
      className="block h-full w-full rounded-2xl"
      aria-label="Flashlight Pilot game canvas"
    />
  );
});

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outer: number, inner: number) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outer);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outer, cy + Math.sin(rot) * outer);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * inner, cy + Math.sin(rot) * inner);
    rot += step;
  }
  ctx.lineTo(cx, cy - outer);
  ctx.closePath();
}

function drawPlane(ctx: CanvasRenderingContext2D, x: number, y: number, tilt: number, now: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // --- 1. Wing Structure (Bottom Layer) ---
  ctx.fillStyle = "#1a1f26"; // Dark base
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(-35, 12); // Wing tip L
  ctx.lineTo(-32, 18);
  ctx.lineTo(0, 10);
  ctx.lineTo(32, 18);
  ctx.lineTo(35, 12); // Wing tip R
  ctx.closePath();
  ctx.fill();

  // Wing Panels & Highlights
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-32, 14); ctx.lineTo(-10, 6);
  ctx.moveTo(32, 14); ctx.lineTo(10, 6);
  ctx.stroke();

  // --- 2. Twin Tail Fins ---
  ctx.fillStyle = "#2c3440";
  // Left Tail
  ctx.beginPath();
  ctx.moveTo(-8, 10);
  ctx.lineTo(-14, 24);
  ctx.lineTo(-6, 22);
  ctx.closePath();
  ctx.fill();
  // Right Tail
  ctx.beginPath();
  ctx.moveTo(8, 10);
  ctx.lineTo(14, 24);
  ctx.lineTo(6, 22);
  ctx.closePath();
  ctx.fill();

  // --- 3. Main Fuselage ---
  // Base body with 3D gradient
  const bodyGrad = ctx.createLinearGradient(-15, 0, 15, 0);
  bodyGrad.addColorStop(0, "#232b35");
  bodyGrad.addColorStop(0.3, "#3d4959");
  bodyGrad.addColorStop(0.5, "#4d5d70"); // Spine highlight
  bodyGrad.addColorStop(0.7, "#3d4959");
  bodyGrad.addColorStop(1, "#232b35");
  ctx.fillStyle = bodyGrad;

  ctx.beginPath();
  ctx.moveTo(0, -32); // Pointy Nose
  ctx.bezierCurveTo(8, -25, 12, 5, 8, 24); // Right side
  ctx.lineTo(-8, 24); // Bottom
  ctx.bezierCurveTo(-12, 5, -8, -25, 0, -32); // Left side
  ctx.closePath();
  ctx.fill();

  // Panel Lines (Stealth detailing)
  ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
  ctx.beginPath();
  ctx.moveTo(0, -15); ctx.lineTo(0, 20); // Center spine
  ctx.moveTo(-6, 0); ctx.lineTo(6, 0);   // Horizontal divider
  ctx.stroke();

  // --- 4. Cockpit Canopy (High Detail) ---
  const canopyGrad = ctx.createRadialGradient(0, -10, 1, 0, -10, 14);
  canopyGrad.addColorStop(0, "rgba(50, 200, 255, 0.9)"); // HUD inner glow
  canopyGrad.addColorStop(0.4, "rgba(20, 40, 60, 0.95)"); // Tinted glass
  canopyGrad.addColorStop(1, "rgba(5, 10, 15, 1)");
  
  ctx.save();
  ctx.shadowColor = "rgba(0, 255, 255, 0.5)";
  ctx.shadowBlur = 10;
  ctx.fillStyle = canopyGrad;
  ctx.beginPath();
  ctx.ellipse(0, -10, 5, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Canopy Reflection
  ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
  ctx.beginPath();
  ctx.ellipse(-2, -15, 1.5, 6, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // --- 5. High-Intensity Vectoring Engines ---
  const enginePulse = 0.9 + Math.sin(Date.now() / 50) * 0.1;
  
  const drawEngine = (ex: number, ey: number) => {
    ctx.save();
    ctx.translate(ex, ey);
    
    // Engine Housing
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.rect(-4, 0, 8, 6);
    ctx.fill();

    // Core Flame Glow
    ctx.shadowColor = "cyan";
    ctx.shadowBlur = 15 * enginePulse;
    const flameGrad = ctx.createLinearGradient(0, 0, 0, 12);
    flameGrad.addColorStop(0, "white");
    flameGrad.addColorStop(0.3, "cyan");
    flameGrad.addColorStop(1, "transparent");
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.ellipse(0, 4, 3, 8 * enginePulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawEngine(-5, 22);
  drawEngine(5, 22);

  // --- 6. Navigation Lights ---
  const blink = Math.floor(now / 500) % 2 === 0;
  if (blink) {
    // Red L
    ctx.fillStyle = "red";
    ctx.shadowColor = "red"; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(-33, 14, 1.5, 0, Math.PI * 2); ctx.fill();
    // Green R
    ctx.fillStyle = "#0f0";
    ctx.shadowColor = "#0f0"; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(33, 14, 1.5, 0, Math.PI * 2); ctx.fill();
  }

  ctx.restore();
}
