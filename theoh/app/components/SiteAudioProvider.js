"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { getHeroAudioUrl } from "../lib/heroMedia";
import { parseJsonResponse } from "../lib/fetchJson";

const MUTE_SESSION_KEY = "theoh_hero_audio_muted_session";
const AUDIO_URL_CACHE_KEY = "theoh_hero_audio_url_v1";
const UNLOCK_EVENT = "theoh-unlock-audio";

const SiteAudioContext = createContext({
  audioUrl: "",
  hasAudio: false,
  muted: true,
  isPlaying: false,
  toggleMute: () => {},
  setMuted: () => {},
  unlockAndPlay: async () => false,
  bootstrapped: false,
});

export function useSiteAudio() {
  return useContext(SiteAudioContext);
}

/** Call from splash / any first user gesture to start music. */
export function requestSiteAudioUnlock() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(UNLOCK_EVENT));
}

function readSessionMuted() {
  try {
    return sessionStorage.getItem(MUTE_SESSION_KEY) === "1";
  } catch (_) {
    return false;
  }
}

function writeSessionMuted(muted) {
  try {
    sessionStorage.setItem(MUTE_SESSION_KEY, muted ? "1" : "0");
  } catch (_) {}
}

function clearLegacyMuteFlags() {
  try {
    localStorage.removeItem("theoh_hero_audio_muted");
    localStorage.removeItem("theoh_hero_audio_muted_v2");
    localStorage.removeItem("theoh_hero_audio_muted_v3");
  } catch (_) {}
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

function isAudible(audio) {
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

  const [audioUrl, setAudioUrl] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    adminRouteRef.current = adminRoute;
  }, [adminRoute]);

  useEffect(() => {
    audioUrlRef.current = audioUrl;
  }, [audioUrl]);

  useEffect(() => {
    clearLegacyMuteFlags();
    wantSoundRef.current = !readSessionMuted();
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

  const clearUnlockListeners = useCallback(() => {
    if (typeof unlockCleanupRef.current === "function") {
      unlockCleanupRef.current();
      unlockCleanupRef.current = null;
    }
    pendingUnlockRef.current = false;
  }, []);

  const prepareElement = useCallback((audio, url) => {
    if (!audio || !url) return;
    audio.loop = true;
    audio.preload = "auto";
    audio.playsInline = true;
    audio.setAttribute("playsinline", "");
    audio.setAttribute("webkit-playsinline", "");
    if (audio.src !== url && audio.getAttribute("src") !== url) {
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
      if (!audio || !url || adminRouteRef.current) return false;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return false;

      prepareElement(audio, url);
      audio.volume = 0.55;
      audio.muted = false;

      try {
        const maybePromise = audio.play();
        if (maybePromise && typeof maybePromise.then === "function") {
          await maybePromise;
        }
        clearUnlockListeners();
        setIsPlaying(true);
        writeSessionMuted(false);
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
      if (playInFlightRef.current === run) playInFlightRef.current = null;
    }
  }, [clearUnlockListeners, prepareElement]);

  const playMutedBridge = useCallback(async () => {
    const audio = audioRef.current;
    const url = audioUrlRef.current;
    if (!audio || !url || adminRouteRef.current) return false;
    prepareElement(audio, url);
    audio.volume = 0.55;
    audio.muted = true;
    try {
      const maybePromise = audio.play();
      if (maybePromise && typeof maybePromise.then === "function") {
        await maybePromise;
      }
      return true;
    } catch (_) {
      return false;
    }
  }, [prepareElement]);

  const unlockAndPlay = useCallback(async () => {
    if (adminRouteRef.current) return false;
    if (!wantSoundRef.current) return false;
    const audio = audioRef.current;
    if (!audio || !audioUrlRef.current) return false;

    // Prefer unmute-in-place if muted autoplay already started.
    if (!audio.paused && audio.muted) {
      audio.muted = false;
      audio.volume = 0.55;
      if (!audio.paused && !audio.muted) {
        clearUnlockListeners();
        setIsPlaying(true);
        writeSessionMuted(false);
        return true;
      }
    }

    const played = await playAudible();
    if (played) return true;

    await playMutedBridge();
    return playAudible();
  }, [clearUnlockListeners, playAudible, playMutedBridge]);

  const armGestureUnlock = useCallback(() => {
    if (pendingUnlockRef.current || typeof window === "undefined") return;
    if (adminRouteRef.current || !wantSoundRef.current) return;
    pendingUnlockRef.current = true;

    let busy = false;
    const onGesture = async () => {
      if (!pendingUnlockRef.current || !wantSoundRef.current || adminRouteRef.current) return;
      if (busy) return;
      busy = true;
      try {
        await unlockAndPlay();
      } finally {
        busy = false;
      }
    };

    const opts = { capture: true, passive: true };
    const events = [
      "pointerdown",
      "touchstart",
      "touchend",
      "mousedown",
      "mouseup",
      "click",
      "keydown",
      "scroll",
      "wheel",
    ];
    events.forEach((evt) => window.addEventListener(evt, onGesture, opts));
    unlockCleanupRef.current = () => {
      events.forEach((evt) => window.removeEventListener(evt, onGesture, opts));
    };
  }, [unlockAndPlay]);

  const startPipeline = useCallback(async () => {
    if (adminRouteRef.current || !audioUrlRef.current || !audioRef.current) return;
    if (!wantSoundRef.current) {
      try {
        audioRef.current.pause();
      } catch (_) {}
      setIsPlaying(false);
      return;
    }

    const played = await playAudible();
    if (played) return;

    await playMutedBridge();
    armGestureUnlock();
  }, [playAudible, playMutedBridge, armGestureUnlock]);

  // Admin: silence
  useEffect(() => {
    if (!adminRoute) return undefined;
    clearUnlockListeners();
    const audio = audioRef.current;
    if (audio) {
      audio.muted = true;
      try {
        audio.pause();
      } catch (_) {}
    }
    setIsPlaying(false);
    return undefined;
  }, [adminRoute, clearUnlockListeners]);

  // When URL is ready, start immediately.
  useEffect(() => {
    if (!audioUrl || adminRoute) return undefined;
    const audio = audioRef.current;
    if (!audio) return undefined;

    wantSoundRef.current = !readSessionMuted();
    prepareElement(audio, audioUrl);

    const onPlaying = () => {
      if (audio && !audio.muted) setIsPlaying(true);
    };
    const onPause = () => setIsPlaying(false);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);

    let cancelled = false;
    const kick = () => {
      if (!cancelled) void startPipeline();
    };

    if (audio.readyState >= 2) kick();
    else {
      audio.addEventListener("canplay", kick, { once: true });
      audio.addEventListener("loadeddata", kick, { once: true });
      try {
        audio.load();
      } catch (_) {}
    }

    const t1 = window.setTimeout(kick, 50);
    const t2 = window.setTimeout(kick, 300);
    const t3 = window.setTimeout(kick, 1000);

    return () => {
      cancelled = true;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
    };
  }, [audioUrl, adminRoute, prepareElement, startPipeline]);

  // Splash / explicit unlock event
  useEffect(() => {
    const onUnlock = async () => {
      wantSoundRef.current = true;
      writeSessionMuted(false);
      const ok = await unlockAndPlay();
      if (!ok) armGestureUnlock();
    };
    window.addEventListener(UNLOCK_EVENT, onUnlock);
    return () => window.removeEventListener(UNLOCK_EVENT, onUnlock);
  }, [unlockAndPlay, armGestureUnlock]);

  // Resume when tab becomes visible again
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (adminRouteRef.current || !wantSoundRef.current) return;
      if (isAudible(audioRef.current)) {
        setIsPlaying(true);
        return;
      }
      void startPipeline();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [startPipeline]);

  const setMuted = useCallback(
    async (nextMuted) => {
      const audio = audioRef.current;
      if (!audio || !audioUrlRef.current || adminRouteRef.current) return false;

      if (!nextMuted) {
        wantSoundRef.current = true;
        writeSessionMuted(false);
        return unlockAndPlay();
      }

      wantSoundRef.current = false;
      clearUnlockListeners();
      audio.muted = true;
      try {
        audio.pause();
      } catch (_) {}
      setIsPlaying(false);
      writeSessionMuted(true);
      return true;
    },
    [unlockAndPlay, clearUnlockListeners]
  );

  const toggleMute = useCallback(async () => {
    if (!audioRef.current || !audioUrlRef.current || adminRouteRef.current) return;
    await setMuted(isAudible(audioRef.current));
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
        unlockAndPlay,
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
        webkit-playsinline=""
      />
    </SiteAudioContext.Provider>
  );
}
