export const CONTACT_PHONE_DIAL = "+918247036103";
export const CONTACT_EMAIL = "theoh2026hyd@gmail.com";
export const CONTACT_LOCATION = "Hyderabad, Telangana, India";
export const CONTACT_LOCATION_MAP_LINK = "https://maps.app.goo.gl/nCmjf7L4mX2zdskt6";
export const CONTACT_INSTAGRAM_URL = "https://www.instagram.com/theoh.hyd";

export function getGmailComposeHref(email = CONTACT_EMAIL) {
  const to = encodeURIComponent(String(email || CONTACT_EMAIL).trim());
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${to}`;
}

export function getPhoneDialHref(phone) {
  const raw = String(phone || CONTACT_PHONE_DIAL).replace(/[\s()-]/g, "");
  if (raw.startsWith("+")) return `tel:${raw}`;
  if (raw.length === 10) return `tel:+91${raw}`;
  return `tel:+${raw.replace(/^\+?/, "")}`;
}
