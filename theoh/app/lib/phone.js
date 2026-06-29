export function normalizePhoneDigits(phone) {
  return (phone || "").replace(/[^0-9]/g, "");
}

export function isValidPhone(phone) {
  return normalizePhoneDigits(phone).length >= 10;
}

export function getStoredPhone() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("theoh_phone") || "";
}
