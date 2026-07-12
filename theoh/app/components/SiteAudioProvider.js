"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { getHeroAudioUrl } from "../lib/heroMedia";
import { parseJsonResponse } from "../lib/fetchJson";

/** Bumped so older autoplay-fail writes that forced mute do not stick. */
const STORAGE_KEY = "theoh_hero_audio_muted_v2";

const SiteAudioContext = createContext({
  audioUrl: "",
  hasAudio: false,
  muted: false,
  toggleMute: () => {},
  setMuted: () => {},
  bootstrapped: false
});

export function useSiteAudio() {
  return useContext(SiteAudioContext);
}

function readStoredMuted() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch (_) {
    return false;
  }
}

function isAdminPath(pathname) {
  return typeof pathname === "string" && (pathname === "/admin" || pathname.startsWith("/admin/"));
}

export default function SiteAudioProvider({ children }) {
  const pathname = usePathname();
  const adminRoute = isAdminPath(pathname);
  const audioRef = useRef(null);
  const mutedRef = useRef(false);
  const pendingUnlockRef = useRef(false);
  const unlockCleanupRef = useRef(null);
  const adminRouteRef = useRef(adminRoute);
  const audioUrlRef = useRef("");
  const playInFlightRef = useRef(null);
  const resumeTimerRef = useRef(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [muted, setMutedState] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    adminRouteRef.current = adminRoute;
  }, [adminRoute]);

  useEffect(() => {
    audioUrlRef.current = audioUrl;
  }, [audioUrl]);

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
        audio.pause();
        return false;
      }
      if (document.visibilityState !== "visible") return false;

      if (!audio.getAttribute("src") && url) {
        audio.src = url;
      }

      audio.muted = false;
      try {
        await audio.play();
        clearUnlockListeners();
        return true;
      } catch (_) {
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
  }, [clearUnlockListeners]);

  const armUnlockOnGesture = useCallback(() => {
    if (pendingUnlockRef.current) return;
    clearUnlockListeners();
    if (typeof window === "undefined") return;
    if (adminRouteRef.current) return;
    pendingUnlockRef.current = true;

    let unlocking = false;
    const unlock = async () => {
      if (!pendingUnlockRef.current || mutedRef.current || adminRouteRef.current) return;
      if (document.visibilityState !== "visible") return;
      if (unlocking) return;
      unlocking = true;
      try {
        const played = await playAudible();
        if (played) {
          setMutedState(false);
          mutedRef.current = false;
          persistMuted(false);
        }
      } finally {
        unlocking = false;
      }
    };

    const opts = { capture: true, passive: true };
    const events = ["pointerdown", "click", "keydown"];
    events.forEach((type) => window.addEventListener(type, unlock, opts));

    unlockCleanupRef.current = () => {
      events.forEach((type) => window.removeEventListener(type, unlock, opts));
    };
  }, [clearUnlockListeners, persistMuted, playAudible]);

  const pauseAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      audio.pause();
    } catch (_) {}
  }, []);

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
    return undefined;
  }, [adminRoute, clearUnlockListeners, clearResumeTimer, pauseAudio]);

  useEffect(() => {
    if (!audioUrl || adminRoute) return undefined;

    const startMuted = readStoredMuted();
    setMutedState(startMuted);
    mutedRef.current = startMuted;

    const audio = audioRef.current;
    if (!audio) return undefined;

    audio.loop = true;
    audio.volume = 0.48;
    audio.preload = "auto";
    audio.setAttribute("playsinline", "true");
    audio.playsInline = true;
    if (audio.getAttribute("src") !== audioUrl) {
      audio.src = audioUrl;
    }

    let cancelled = false;

    const preparePlayback = async () => {
      if (cancelled || adminRouteRef.current) return;

      if (startMuted) {
        audio.muted = true;
        audio.pause();
        return;
      }

      mutedRef.current = false;
      setMutedState(false);

      const played = await playAudible();
      if (cancelled || adminRouteRef.current) return;

      if (played) {
        persistMuted(false);
        return;
      }

      armUnlockOnGesture();
    };

    if (audio.readyState >= 2) {
      void preparePlayback();
    } else {
      audio.addEventListener("canplay", preparePlayback, { once: true });
      try {
        audio.load();
      } catch (_) {}
    }

    return () => {
      cancelled = true;
      audio.removeEventListener("canplay", preparePlayback);
      clearUnlockListeners();
      try {
        audio.pause();
      } catch (_) {}
    };
  }, [audioUrl, adminRoute, playAudible, persistMuted, armUnlockOnGesture, clearUnlockListeners]);

  useEffect(() => {
    const resumeIfAllowed = () => {
      if (document.visibilityState !== "visible") return;
      if (adminRouteRef.current) return;
      if (mutedRef.current) return;
      void playAudible().then((played) => {
        if (!played && !mutedRef.current) armUnlockOnGesture();
      });
    };

    const scheduleResume = () => {
      clearResumeTimer();
      resumeTimerRef.current = window.setTimeout(() => {
        resumeTimerRef.current = null;
        resumeIfAllowed();
      }, 180);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        clearResumeTimer();
        pauseAudio();
        return;
      }
      scheduleResume();
    };

    const handlePageShow = () => {
      scheduleResume();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      clearResumeTimer();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pageshow", handlePageShow);
      clearUnlockListeners();
      pauseAudio();
    };
  }, [pauseAudio, playAudible, armUnlockOnGesture, clearUnlockListeners, clearResumeTimer]);

  const setMuted = useCallback(
    async (nextMuted) => {
      const audio = audioRef.current;
      if (!audio || !audioUrlRef.current || adminRouteRef.current) return false;

      if (!nextMuted) {
        mutedRef.current = false;
        setMutedState(false);
        persistMuted(false);
        const played = await playAudible();
        if (!played) {
          armUnlockOnGesture();
          return false;
        }
        return true;
      }

      clearUnlockListeners();
      audio.muted = true;
      try {
        audio.pause();
      } catch (_) {}
      setMutedState(true);
      mutedRef.current = true;
      persistMuted(true);
      return true;
    },
    [persistMuted, playAudible, armUnlockOnGesture, clearUnlockListeners]
  );

  const toggleMute = useCallback(async () => {
    if (!audioRef.current || !audioUrlRef.current || adminRouteRef.current) return;
    await setMuted(!mutedRef.current);
  }, [setMuted]);

  const hasAudio = Boolean(audioUrl) && !adminRoute;

  return (
    <SiteAudioContext.Provider
      value={{
        audioUrl: adminRoute ? "" : audioUrl,
        hasAudio,
        muted: adminRoute ? true : muted,
        toggleMute,
        setMuted,
        bootstrapped
      }}
    >
      {children}
      <audio
        ref={audioRef}
        className="site-background-audio"
        preload="auto"
        playsInline
      />
    </SiteAudioContext.Provider>
  );
}
