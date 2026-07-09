export const LANDING_NAV_OFFSET = 80;

export function getSectionScrollTop(sectionId) {
  if (typeof window === "undefined") return null;
  const element = document.getElementById(sectionId);
  if (!element) return null;
  return Math.max(0, element.getBoundingClientRect().top + window.scrollY - LANDING_NAV_OFFSET);
}

export function scrollToLandingSection(sectionId, { behavior = "smooth" } = {}) {
  const top = getSectionScrollTop(sectionId);
  if (top == null) return false;
  window.scrollTo({ top, behavior });
  return true;
}

/** Keeps correcting scroll position while layout above the target section is still loading. */
export function scrollToLandingSectionWithRetry(
  sectionId,
  { behavior = "smooth", maxAttempts = 25, intervalMs = 120, onComplete } = {}
) {
  let attempt = 0;
  let cancelled = false;
  let timerId = null;

  const cleanup = () => {
    cancelled = true;
    if (timerId) clearTimeout(timerId);
  };

  const tryScroll = () => {
    if (cancelled) return;
    const useSmooth = attempt === 0 ? behavior : "auto";
    scrollToLandingSection(sectionId, { behavior: useSmooth });
    attempt += 1;
    if (attempt < maxAttempts) {
      timerId = setTimeout(tryScroll, intervalMs);
    } else if (onComplete) {
      onComplete();
    }
  };

  tryScroll();
  return cleanup;
}
