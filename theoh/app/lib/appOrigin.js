/**
 * Canonical app origin for OAuth redirects and absolute email links.
 * Prefer NEXT_PUBLIC_SITE_URL on Vercel so redirect_uri matches Google Console exactly.
 */
export function getSiteOrigin() {
  const fromEnv = String(process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  const vercel = String(process.env.VERCEL_URL || "").trim().replace(/\/$/, "");
  if (vercel) return vercel.startsWith("http") ? vercel : `https://${vercel}`;
  return "";
}

export function getAppOrigin(request) {
  const fromEnv = getSiteOrigin();
  if (fromEnv) return fromEnv;
  return new URL(request.url).origin;
}
