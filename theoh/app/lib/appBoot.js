export const BOOT_SESSION_KEY = "theoh_boot_complete";

export function hasCompletedAppBoot() {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(BOOT_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function markAppBootComplete() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(BOOT_SESSION_KEY, "1");
  } catch {
    // Ignore storage failures — splash may show again this session.
  }
}
