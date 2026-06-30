export function normalizePhoneDigits(phone) {
  return (phone || "").replace(/[^0-9]/g, "");
}

/** Last 10 digits — used for consistent order/wallet lookups. */
export function getPhoneLast10(phone) {
  const digits = normalizePhoneDigits(phone);
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function isValidPhone(phone) {
  return normalizePhoneDigits(phone).length >= 10;
}

export function getStoredPhone() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("theoh_phone") || "";
}
