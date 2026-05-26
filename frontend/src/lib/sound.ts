import bgMusic from "@/assets/joyinsound-corporate-upbeat-motivational-music-royalty-free-496474.mp3";

// Simple sound management for the game
type SoundListener = (muted: boolean) => void;

class SoundManager {
  private ctx: AudioContext | null = null;
  private music: HTMLAudioElement | null = null;
  private engineGain: GainNode | null = null;
  private muted = false;
  private engineStarted = false;
  private listeners: Set<SoundListener> = new Set();

  constructor() {
    if (typeof window !== "undefined") {
      this.music = new Audio(bgMusic);
      this.music.loop = true;
      this.music.volume = 0.4;
    }
  }

  subscribe(listener: SoundListener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((listener) => listener(this.muted));
  }

  async resume() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.engineGain = this.ctx.createGain();
      this.engineGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
    if (this.music && this.music.paused && this.engineStarted) {
      this.music.play().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.music) {
      this.music.muted = this.muted;
    }
    if (this.ctx && this.engineGain) {
      this.engineGain.gain.setTargetAtTime(this.muted ? 0 : 0.4, this.ctx.currentTime, 0.1);
    }
    this.notify();
    return this.muted;
  }

  isMuted() { return this.muted; }

  play(name: string) {
    // SFX placeholder
  }

  startEngine() {
    if (this.engineStarted) return;
    this.engineStarted = true;
    
    if (this.music) {
      this.music.currentTime = 0;
      this.music.muted = this.muted;
      this.music.play().catch(() => {
        // May fail if no user interaction yet, resume() will catch it
      });
    }
  }

  stopEngine() {
    if (this.music) {
      this.music.pause();
    }
    this.engineStarted = false;
  }

  setEngineIntensity(v: number) {
    if (this.music && !this.muted) {
      // Subtle volume change based on intensity
      this.music.volume = 0.2 + v * 0.3;
    }
  }
}

export const sound = new SoundManager();
