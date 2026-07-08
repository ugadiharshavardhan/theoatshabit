"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { getHeroAudioUrl } from "../lib/heroMedia";
import { parseJsonResponse } from "../lib/fetchJson";

const STORAGE_KEY = "theoh_hero_audio_muted";

const SiteAudioContext = createContext({
  audioUrl: "",
  hasAudio: false,
  muted: true,
  toggleMute: () => {},
  setMuted: () => {}
});

export function useSiteAudio() {
  return useContext(SiteAudioContext);
}

export default function SiteAudioProvider({ children }) {
  const audioRef = useRef(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [muted, setMutedState] = useState(true);
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/menu", { cache: "no-store" })
      .then((res) => parseJsonResponse(res))
      .then((data) => {
        if (cancelled || !data.success) return;
        const url = getHeroAudioUrl(data.settings || {});
        setAudioUrl(url);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setBootstrapped(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!audioUrl) return undefined;

    let startMuted = true;
    try {
      startMuted = localStorage.getItem(STORAGE_KEY) !== "0";
    } catch (_) {
      startMuted = true;
    }
    setMutedState(startMuted);

    const audio = audioRef.current;
    if (!audio) return undefined;

    audio.loop = true;
    audio.volume = 0.48;
    audio.preload = "auto";
    audio.playsInline = true;
    audio.src = audioUrl;

    const startPlayback = async () => {
      audio.muted = startMuted;
      try {
        await audio.play();
      } catch (_) {
        audio.muted = true;
        setMutedState(true);
        if (!startMuted) persistMuted(true);
      }
    };

    audio.addEventListener("canplay", startPlayback, { once: true });
    audio.load();

    return () => {
      audio.removeEventListener("canplay", startPlayback);
    };
  }, [audioUrl]);

  const persistMuted = useCallback((nextMuted) => {
    try {
      localStorage.setItem(STORAGE_KEY, nextMuted ? "1" : "0");
    } catch (_) {}
  }, []);

  const setMuted = useCallback(
    async (nextMuted) => {
      const audio = audioRef.current;
      if (!audio || !audioUrl) return false;

      if (!nextMuted) {
        audio.muted = false;
        try {
          await audio.play();
        } catch (_) {
          audio.muted = true;
          setMutedState(true);
          persistMuted(true);
          return false;
        }
      } else {
        audio.muted = true;
        audio.play().catch(() => {});
      }

      setMutedState(nextMuted);
      persistMuted(nextMuted);
      return true;
    },
    [audioUrl, persistMuted]
  );

  const toggleMute = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    await setMuted(!audio.muted);
  }, [audioUrl, setMuted]);

  const hasAudio = Boolean(audioUrl);

  return (
    <SiteAudioContext.Provider
      value={{
        audioUrl,
        hasAudio,
        muted,
        toggleMute,
        setMuted,
        bootstrapped
      }}
    >
      {children}
      <audio ref={audioRef} className="site-background-audio" preload="auto" playsInline />
    </SiteAudioContext.Provider>
  );
}
