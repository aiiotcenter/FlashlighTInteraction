import { useEffect, useRef } from "react";
import bgImage from "@/assets/itachi-bg.jpeg";

/**
 * Cinematic background:
 *  - Custom reference image (Itachi) as primary background (Full Visibility)
 *  - parallax stars
 *  - drifting nebula clouds
 *  - subtle particles
 */
export function SpaceBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const layers = [
      { count: 80, speed: 0.05, size: [0.4, 1.0], alpha: 0.4 },
      { count: 60, speed: 0.12, size: [0.6, 1.6], alpha: 0.6 },
      { count: 30, speed: 0.25, size: [1.0, 2.2], alpha: 0.8 },
    ].map((l) => ({
      ...l,
      stars: Array.from({ length: l.count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: l.size[0] + Math.random() * (l.size[1] - l.size[0]),
        tw: Math.random() * Math.PI * 2,
      })),
    }));

    const particles = Array.from({ length: 15 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1 + Math.random() * 2,
      vx: (Math.random() - 0.5) * 0.2,
      vy: -0.1 - Math.random() * 0.3,
      hue: Math.random() < 0.5 ? 195 : 320,
    }));

    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const tick = () => {
      ctx.clearRect(0, 0, w, h);

      // nebula gradients - extremely subtle to keep image clear
      const g1 = ctx.createRadialGradient(w * 0.2, h * 0.3, 10, w * 0.2, h * 0.3, Math.max(w, h) * 0.5);
      g1.addColorStop(0, "rgba(120, 60, 200, 0.05)");
      g1.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      // stars
      for (const layer of layers) {
        for (const s of layer.stars) {
          s.y += layer.speed;
          if (s.y > h) {
            s.y = -2;
            s.x = Math.random() * w;
          }
          s.tw += 0.04;
          const a = layer.alpha * (0.6 + 0.4 * Math.sin(s.tw));
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(220, 240, 255, ${a})`;
          ctx.shadowColor = "rgba(140, 200, 255, 0.6)";
          ctx.shadowBlur = s.r * 3;
          ctx.fill();
        }
      }
      ctx.shadowBlur = 0;

      // particles
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 90%, 70%, 0.7)`;
        ctx.shadowColor = `hsla(${p.hue}, 90%, 70%, 0.7)`;
        ctx.shadowBlur = 10;
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-black">
      {/* Background Image - Full Visibility */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-100"
        style={{ 
          backgroundImage: `url(${bgImage})`, 
          filter: "none" 
        }}
        aria-hidden="true"
      />
      
      {/* Canvas for stars and particles - drawn over the image */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      
      {/* Extremely faint vignette just for depth, optional */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 70%, rgba(0,0,0,0.3) 100%)",
        }}
      />
    </div>
  );
}
