import { useEffect, useRef, useState } from "react";

export type ConnStatus = "connecting" | "connected" | "reconnecting" | "disconnected";

export interface Player {
  x: number;
  y: number;
}

export type PlanePos = Player;

export interface GameObject {
  x: number;
  y: number;
  r: number;
  vy: number;
  rot: number;
}

export interface GameStateData {
  player: Player;
  bombs: GameObject[];
  stars: GameObject[];
  score: number;
  lives: number;
  level: number;
  status: "loading" | "playing" | "paused" | "gameover";
  speed_level: number;
  invulnerable: boolean;
}

/**
 * Connects to a backend WebSocket that streams the full game state.
 */
export function useFlashlightGame(opts?: { url?: string; targetEl?: HTMLElement | null }) {
  const [status, setStatus] = useState<ConnStatus>("connecting");
  const [gameState, setGameState] = useState<GameStateData | null>(null);
  const posRef = useRef({ x: 0.5, y: 0.85 });
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    // Determine WebSocket URL: use env var or default to localhost
    const url = opts?.url || "ws://localhost:8000/ws/game";
    let cancelled = false;
    let retry = 0;

    const tryConnect = () => {
      try {
        setStatus(retry === 0 ? "connecting" : "reconnecting");
        const ws = new WebSocket(url);
        wsRef.current = ws;

        ws.onopen = () => {
          retry = 0;
          setStatus("connected");
          console.log("WebSocket Connected");
        };

        ws.onmessage = (ev) => {
          try {
            const data = JSON.parse(ev.data) as GameStateData;
            if (data.player) {
              setGameState(data);
              posRef.current = { x: data.player.x, y: data.player.y };
            }
          } catch (err) {
            console.error("Error parsing WebSocket message:", err);
          }
        };

        ws.onerror = () => {
          setStatus("reconnecting");
        };

        ws.onclose = () => {
          if (cancelled) return;
          setStatus(retry > 5 ? "disconnected" : "reconnecting");
          retry++;
          setTimeout(tryConnect, Math.min(5000, 1000 * retry));
        };
      } catch (err) {
        console.error("WebSocket connection error:", err);
        setStatus("disconnected");
      }
    };

    tryConnect();

    return () => {
      cancelled = true;
      if (wsRef.current) {
        const ws = wsRef.current;
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        if (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
        wsRef.current = null;
      }
    };
  }, [opts?.url]);

  const sendCommand = (command: string) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ command }));
    }
  };

  return { status, gameState, posRef, sendCommand };
}
