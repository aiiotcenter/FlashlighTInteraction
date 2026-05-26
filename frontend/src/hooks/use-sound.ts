import { useEffect, useState } from "react";
import { sound } from "@/lib/sound";

export function useSound() {
  const [muted, setMuted] = useState(() => sound.isMuted());
  useEffect(() => {
    const unsub = sound.subscribe(setMuted);
    return () => { unsub(); };
  }, []);
  return {
    muted,
    toggle: () => { sound.resume(); sound.toggleMute(); },
    play: sound.play.bind(sound),
  };
}