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

function releaseAudioElement(audio) {
  if (!audio) return;
  audio.pause();
  try {
    audio.currentTime = 0;
  } catch (_) {}
  audio.removeAttribute("src");
  try {
    audio.load();
  } catch (_) {}
}

export default function SiteAudioProvider({ children }) {
  const audioRef = useRef(null);
  const mutedRef = useRef(true);
  const [audioUrl, setAudioUrl] = useState("");
  const [muted, setMutedState] = useState(true);
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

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

  const persistMuted = useCallback((nextMuted) => {
    try {
      localStorage.setItem(STORAGE_KEY, nextMuted ? "1" : "0");
    } catch (_) {}
  }, []);

  const playAudible = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return false;

    audio.muted = false;
    try {
      await audio.play();
      return true;
    } catch (_) {
      audio.pause();
      audio.muted = true;
      setMutedState(true);
      persistMuted(true);
      return false;
    }
  }, [audioUrl, persistMuted]);

  const pauseAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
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
    mutedRef.current = startMuted;

    const audio = audioRef.current;
    if (!audio) return undefined;

    audio.loop = true;
    audio.volume = 0.48;
    audio.preload = "auto";
    audio.playsInline = true;
    audio.src = audioUrl;

    const preparePlayback = async () => {
      if (startMuted) {
        audio.muted = true;
        audio.pause();
        return;
      }
      await playAudible();
    };

    audio.addEventListener("canplay", preparePlayback, { once: true });
    audio.load();

    return () => {
      audio.removeEventListener("canplay", preparePlayback);
      releaseAudioElement(audio);
    };
  }, [audioUrl, playAudible]);

  useEffect(() => {
    const stopForBackground = () => {
      pauseAudio();
    };

    const resumeIfAllowed = () => {
      if (document.visibilityState !== "visible") return;
      if (mutedRef.current) return;
      void playAudible();
    };

    const handlePageHide = () => {
      releaseAudioElement(audioRef.current);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        stopForBackground();
        return;
      }
      resumeIfAllowed();
    };

    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("beforeunload", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("beforeunload", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      releaseAudioElement(audioRef.current);
    };
  }, [pauseAudio, playAudible]);

  const setMuted = useCallback(
    async (nextMuted) => {
      const audio = audioRef.current;
      if (!audio || !audioUrl) return false;

      if (!nextMuted) {
        const played = await playAudible();
        if (!played) return false;
      } else {
        audio.muted = true;
        audio.pause();
      }

      setMutedState(nextMuted);
      mutedRef.current = nextMuted;
      persistMuted(nextMuted);
      return true;
    },
    [audioUrl, persistMuted, playAudible]
  );

  const toggleMute = useCallback(async () => {
    if (!audioRef.current || !audioUrl) return;
    await setMuted(!mutedRef.current);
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
