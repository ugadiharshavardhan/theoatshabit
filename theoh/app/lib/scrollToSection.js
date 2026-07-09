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
  {
    behavior = "smooth",
    maxAttempts = 25,
    intervalMs = 120,
    onComplete,
    enableRetry = true
  } = {}
) {
  let attempt = 0;
  let cancelled = false;
  let timerId = null;
  const totalAttempts = enableRetry ? maxAttempts : 1;

  const cleanup = () => {
    cancelled = true;
    if (timerId) clearTimeout(timerId);
  };

  const finish = () => {
    if (onComplete) onComplete();
  };

  const tryScroll = () => {
    if (cancelled) return;

    const targetTop = getSectionScrollTop(sectionId);
    if (targetTop == null) {
      finish();
      return;
    }

    const drift = Math.abs(window.scrollY - targetTop);
    const settled = drift < 6;

    if (!settled) {
      const useSmooth = attempt === 0 ? behavior : "auto";
      scrollToLandingSection(sectionId, { behavior: useSmooth });
    }

    attempt += 1;

    if (settled || attempt >= totalAttempts) {
      finish();
      return;
    }

    timerId = setTimeout(tryScroll, intervalMs);
  };

  tryScroll();
  return cleanup;
}
