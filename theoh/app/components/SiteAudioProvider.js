"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { getHeroAudioUrl } from "../lib/heroMedia";
import { parseJsonResponse } from "../lib/fetchJson";

/** Explicit mute preference only — never set just because autoplay was blocked. */
const MUTE_STORAGE_KEY = "theoh_hero_audio_muted_v3";
const AUDIO_URL_CACHE_KEY = "theoh_hero_audio_url_v1";

const SiteAudioContext = createContext({
  audioUrl: "",
  hasAudio: false,
  muted: true,
  isPlaying: false,
  toggleMute: () => {},
  setMuted: () => {},
  bootstrapped: false,
});

export function useSiteAudio() {
  return useContext(SiteAudioContext);
}

function readStoredMuted() {
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === "1";
  } catch (_) {
    return false;
  }
}

function readCachedAudioUrl() {
  try {
    return String(localStorage.getItem(AUDIO_URL_CACHE_KEY) || "").trim();
  } catch (_) {
    return "";
  }
}

function writeCachedAudioUrl(url) {
  try {
    if (url) localStorage.setItem(AUDIO_URL_CACHE_KEY, url);
  } catch (_) {}
}

function isAdminPath(pathname) {
  return typeof pathname === "string" && (pathname === "/admin" || pathname.startsWith("/admin/"));
}

function isAudiblePlayback(audio) {
  return Boolean(audio && !audio.paused && !audio.muted);
}

export default function SiteAudioProvider({ children }) {
  const pathname = usePathname();
  const adminRoute = isAdminPath(pathname);

  const audioRef = useRef(null);
  const wantSoundRef = useRef(true);
  const adminRouteRef = useRef(adminRoute);
  const audioUrlRef = useRef("");
  const playInFlightRef = useRef(null);
  const unlockCleanupRef = useRef(null);
  const pendingUnlockRef = useRef(false);
  const resumeTimerRef = useRef(null);

  const [audioUrl, setAudioUrl] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    adminRouteRef.current = adminRoute;
  }, [adminRoute]);

  useEffect(() => {
    audioUrlRef.current = audioUrl;
  }, [audioUrl]);

  // Hydrate mute preference + cached URL immediately (no API wait on return visits).
  useEffect(() => {
    wantSoundRef.current = !readStoredMuted();
    const cached = readCachedAudioUrl();
    if (cached) setAudioUrl(cached);
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/menu", { cache: "no-store" })
      .then((res) => parseJsonResponse(res))
      .then((data) => {
        if (cancelled || !data?.success) return;
        const url = getHeroAudioUrl(data.settings || {});
        if (!url) return;
        writeCachedAudioUrl(url);
        setAudioUrl((prev) => (prev === url ? prev : url));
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
      localStorage.setItem(MUTE_STORAGE_KEY, nextMuted ? "1" : "0");
    } catch (_) {}
  }, []);

  const clearUnlockListeners = useCallback(() => {
    if (typeof unlockCleanupRef.current === "function") {
      unlockCleanupRef.current();
      unlockCleanupRef.current = null;
    }
    pendingUnlockRef.current = false;
  }, []);

  const clearResumeTimer = useCallback(() => {
    if (resumeTimerRef.current != null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  }, []);

  const configureAudioElement = useCallback((audio, url) => {
    if (!audio || !url) return;
    audio.loop = true;
    audio.preload = "auto";
    audio.setAttribute("playsinline", "true");
    audio.setAttribute("webkit-playsinline", "true");
    audio.playsInline = true;
    if (audio.getAttribute("src") !== url) {
      audio.src = url;
    }
  }, []);

  const playAudible = useCallback(async () => {
    if (playInFlightRef.current) {
      try {
        return await playInFlightRef.current;
      } catch (_) {
        return false;
      }
    }

    const run = (async () => {
      const audio = audioRef.current;
      const url = audioUrlRef.current;
      if (!audio || !url) return false;
      if (adminRouteRef.current) {
        try {
          audio.pause();
        } catch (_) {}
        setIsPlaying(false);
        return false;
      }
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return false;
      }

      configureAudioElement(audio, url);
      audio.volume = 0.48;
      audio.muted = false;

      try {
        await audio.play();
        clearUnlockListeners();
        setIsPlaying(true);
        return true;
      } catch (_) {
        setIsPlaying(false);
        return false;
      }
    })();

    playInFlightRef.current = run;
    try {
      return await run;
    } finally {
      if (playInFlightRef.current === run) {
        playInFlightRef.current = null;
      }
    }
  }, [clearUnlockListeners, configureAudioElement]);

  /** Start muted playback immediately (allowed by iOS/Android), unmute on first gesture. */
  const playMutedUntilGesture = useCallback(async () => {
    const audio = audioRef.current;
    const url = audioUrlRef.current;
    if (!audio || !url || adminRouteRef.current) return false;

    configureAudioElement(audio, url);
    audio.volume = 0.48;
    audio.muted = true;

    try {
      await audio.play();
      setIsPlaying(false);
      return true;
    } catch (_) {
      setIsPlaying(false);
      return false;
    }
  }, [configureAudioElement]);

  const unmuteIfPlaying = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !audioUrlRef.current || adminRouteRef.current) return false;
    if (!wantSoundRef.current) return false;

    // If already playing muted, unmute without a second play() when possible.
    if (!audio.paused && audio.muted) {
      audio.muted = false;
      audio.volume = 0.48;
      if (!audio.paused && !audio.muted) {
        clearUnlockListeners();
        setIsPlaying(true);
        persistMuted(false);
        return true;
      }
    }

    return playAudible();
  }, [clearUnlockListeners, persistMuted, playAudible]);

  const armUnlockOnGesture = useCallback(() => {
    if (pendingUnlockRef.current) return;
    if (typeof window === "undefined") return;
    if (adminRouteRef.current) return;
    if (!wantSoundRef.current) return;

    pendingUnlockRef.current = true;

    let unlocking = false;
    const unlock = async () => {
      if (!pendingUnlockRef.current || !wantSoundRef.current || adminRouteRef.current) return;
      if (document.visibilityState !== "visible") return;
      if (unlocking) return;
      unlocking = true;
      try {
        const played = await unmuteIfPlaying();
        if (played) {
          persistMuted(false);
        } else {
          const retried = await playAudible();
          if (retried) persistMuted(false);
        }
      } finally {
        unlocking = false;
      }
    };

    // Broad early gestures — first touch/scroll/click unlocks mobile autoplay.
    const opts = { capture: true, passive: true };
    const events = [
      "pointerdown",
      "touchstart",
      "touchend",
      "mousedown",
      "click",
      "keydown",
      "scroll",
      "wheel",
    ];
    events.forEach((type) => window.addEventListener(type, unlock, opts));

    unlockCleanupRef.current = () => {
      events.forEach((type) => window.removeEventListener(type, unlock, opts));
    };
  }, [unmuteIfPlaying, playAudible, persistMuted]);

  const pauseAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      audio.pause();
    } catch (_) {}
    setIsPlaying(false);
  }, []);

  const startPlaybackPipeline = useCallback(async () => {
    if (adminRouteRef.current) return;
    if (!audioUrlRef.current || !audioRef.current) return;
    if (!wantSoundRef.current) {
      pauseAudio();
      return;
    }

    // 1) Try full-volume autoplay immediately (works on many desktops / returning visits).
    const audible = await playAudible();
    if (audible) {
      persistMuted(false);
      return;
    }

    // 2) iOS/Android: start muted now, then unmute on first user gesture.
    await playMutedUntilGesture();
    armUnlockOnGesture();
  }, [playAudible, playMutedUntilGesture, armUnlockOnGesture, persistMuted, pauseAudio]);

  useEffect(() => {
    if (!adminRoute) return undefined;
    clearResumeTimer();
    clearUnlockListeners();
    pauseAudio();
    const audio = audioRef.current;
    if (audio) {
      audio.muted = true;
      try {
        audio.pause();
      } catch (_) {}
    }
    setIsPlaying(false);
    return undefined;
  }, [adminRoute, clearUnlockListeners, clearResumeTimer, pauseAudio]);

  useEffect(() => {
    if (!audioUrl || adminRoute) return undefined;

    const audio = audioRef.current;
    if (!audio) return undefined;

    wantSoundRef.current = !readStoredMuted();
    configureAudioElement(audio, audioUrl);

    const onPlaying = () => {
      if (!audio.muted && wantSoundRef.current) setIsPlaying(true);
    };
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);

    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);

    let cancelled = false;

    const kickoff = async () => {
      if (cancelled || adminRouteRef.current) return;
      await startPlaybackPipeline();
    };

    if (audio.readyState >= 2) {
      void kickoff();
    } else {
      const onCanPlay = () => {
        void kickoff();
      };
      audio.addEventListener("canplay", onCanPlay, { once: true });
      audio.addEventListener("loadeddata", onCanPlay, { once: true });
      try {
        audio.load();
      } catch (_) {}
    }

    // Extra immediate attempt after a tick (helps after SPA navigations).
    const t1 = window.setTimeout(() => {
      if (!cancelled) void startPlaybackPipeline();
    }, 120);
    const t2 = window.setTimeout(() => {
      if (!cancelled && wantSoundRef.current && !isAudiblePlayback(audioRef.current)) {
        void startPlaybackPipeline();
      }
    }, 600);

    return () => {
      cancelled = true;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      clearUnlockListeners();
    };
  }, [
    audioUrl,
    adminRoute,
    configureAudioElement,
    startPlaybackPipeline,
    clearUnlockListeners,
  ]);

  useEffect(() => {
    const resumeIfAllowed = () => {
      if (document.visibilityState !== "visible") return;
      if (adminRouteRef.current) return;
      if (!wantSoundRef.current) return;
      if (isAudiblePlayback(audioRef.current)) {
        setIsPlaying(true);
        return;
      }
      void startPlaybackPipeline();
    };

    const scheduleResume = () => {
      clearResumeTimer();
      resumeTimerRef.current = window.setTimeout(() => {
        resumeTimerRef.current = null;
        resumeIfAllowed();
      }, 120);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        clearResumeTimer();
        // Keep element ready; pause to avoid background battery use.
        pauseAudio();
        return;
      }
      scheduleResume();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pageshow", scheduleResume);
    window.addEventListener("focus", scheduleResume);

    return () => {
      clearResumeTimer();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pageshow", scheduleResume);
      window.removeEventListener("focus", scheduleResume);
    };
  }, [startPlaybackPipeline, pauseAudio, clearResumeTimer]);

  const setMuted = useCallback(
    async (nextMuted) => {
      const audio = audioRef.current;
      if (!audio || !audioUrlRef.current || adminRouteRef.current) return false;

      if (!nextMuted) {
        wantSoundRef.current = true;
        persistMuted(false);
        const played = await playAudible();
        if (!played) {
          await playMutedUntilGesture();
          armUnlockOnGesture();
          return false;
        }
        return true;
      }

      wantSoundRef.current = false;
      clearUnlockListeners();
      audio.muted = true;
      try {
        audio.pause();
      } catch (_) {}
      setIsPlaying(false);
      persistMuted(true);
      return true;
    },
    [persistMuted, playAudible, playMutedUntilGesture, armUnlockOnGesture, clearUnlockListeners]
  );

  const toggleMute = useCallback(async () => {
    if (!audioRef.current || !audioUrlRef.current || adminRouteRef.current) return;
    const currentlyPlaying = isAudiblePlayback(audioRef.current);
    await setMuted(currentlyPlaying);
  }, [setMuted]);

  const hasAudio = Boolean(audioUrl) && !adminRoute;
  const muted = adminRoute ? true : !isPlaying;

  return (
    <SiteAudioContext.Provider
      value={{
        audioUrl: adminRoute ? "" : audioUrl,
        hasAudio,
        muted,
        isPlaying: adminRoute ? false : isPlaying,
        toggleMute,
        setMuted,
        bootstrapped,
      }}
    >
      {children}
      <audio
        ref={audioRef}
        className="site-background-audio"
        preload="auto"
        playsInline
        // eslint-disable-next-line react/no-unknown-property
        webkit-playsinline="true"
      />
    </SiteAudioContext.Provider>
  );
}
