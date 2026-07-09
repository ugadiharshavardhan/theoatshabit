import { useEffect, useRef } from "react";

export const OVERLAY_HISTORY_KEY = "theohOverlay";

let suppressOverlayPush = false;

export function pushOverlayHistory(overlayId) {
  if (typeof window === "undefined" || suppressOverlayPush || !overlayId) return;
  window.history.pushState(
    { [OVERLAY_HISTORY_KEY]: overlayId, ts: Date.now() },
    "",
    window.location.href
  );
}

export function suppressOverlayHistoryPush() {
  suppressOverlayPush = true;
  window.setTimeout(() => {
    suppressOverlayPush = false;
  }, 0);
}

export function backOverlayHistory() {
  if (typeof window === "undefined") return false;
  if (window.history.state?.[OVERLAY_HISTORY_KEY]) {
    window.history.back();
    return true;
  }
  return false;
}

export function useOverlayBack(isActive, overlayId, onBack) {
  const onBackRef = useRef(onBack);
  const lastPushedIdRef = useRef(null);

  useEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  useEffect(() => {
    if (!isActive || !overlayId) {
      lastPushedIdRef.current = null;
      return;
    }

    if (lastPushedIdRef.current !== overlayId) {
      pushOverlayHistory(overlayId);
      lastPushedIdRef.current = overlayId;
    }

    const handlePopState = () => {
      suppressOverlayHistoryPush();
      lastPushedIdRef.current = null;
      onBackRef.current?.();
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [isActive, overlayId]);
}
