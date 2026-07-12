/**
 * Canonical app origin for OAuth redirects and absolute email links.
 *
 * Priority:
 * 1. Public request host (x-forwarded-host / host) — never ignore what the visitor actually used
 * 2. NEXT_PUBLIC_SITE_URL when it is a real public URL (not localhost)
 * 3. Vercel deployment / production URL
 * 4. request.url origin (local dev)
 */

function stripTrailingSlash(value) {
  return String(value || "").trim().replace(/\/$/, "");
}

function isLocalHostName(hostname) {
  const host = String(hostname || "")
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, "");
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".localhost")
  );
}

function isLocalOrigin(originOrUrl) {
  try {
    const raw = String(originOrUrl || "").trim();
    if (!raw) return true;
    const withProtocol = /^https?:\/\//i.test(raw) ? raw : `http://${raw}`;
    return isLocalHostName(new URL(withProtocol).hostname);
  } catch {
    return /localhost|127\.0\.0\.1/i.test(String(originOrUrl || ""));
  }
}

export function getSiteOrigin() {
  const fromEnv = stripTrailingSlash(process.env.NEXT_PUBLIC_SITE_URL);
  if (fromEnv && !isLocalOrigin(fromEnv)) return fromEnv;

  const vercelProd = stripTrailingSlash(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  if (vercelProd) {
    return vercelProd.startsWith("http") ? vercelProd : `https://${vercelProd}`;
  }

  const vercel = stripTrailingSlash(process.env.VERCEL_URL);
  if (vercel) {
    return vercel.startsWith("http") ? vercel : `https://${vercel}`;
  }

  return fromEnv && !isLocalOrigin(fromEnv) ? fromEnv : "";
}

function getRequestOrigin(request) {
  if (!request) return "";

  const forwardedHost = request.headers?.get?.("x-forwarded-host");
  const hostHeader = request.headers?.get?.("host");
  const host = stripTrailingSlash(
    String(forwardedHost || hostHeader || "")
      .split(",")[0]
      .trim()
  );

  if (host && !isLocalHostName(host)) {
    const protoHeader = request.headers?.get?.("x-forwarded-proto");
    const proto = String(protoHeader || "https")
      .split(",")[0]
      .trim()
      .toLowerCase();
    const safeProto = proto === "http" || proto === "https" ? proto : "https";
    return `${safeProto}://${host}`;
  }

  try {
    const origin = new URL(request.url).origin;
    if (origin && !isLocalOrigin(origin)) return origin;
    // Local development: allow localhost from the request itself.
    if (origin && isLocalOrigin(origin) && isLocalHostName(host || "localhost")) {
      return origin;
    }
  } catch {
    // ignore
  }

  return "";
}

/**
 * Origin used for Google OAuth redirect_uri and post-login redirects.
 * Never send iOS/Safari users to localhost when they opened a public site.
 */
export function getAppOrigin(request) {
  const requestOrigin = getRequestOrigin(request);
  if (requestOrigin && !isLocalOrigin(requestOrigin)) {
    return requestOrigin;
  }

  const configured = getSiteOrigin();
  if (configured) return configured;

  // Local dev only
  if (requestOrigin) return requestOrigin;

  try {
    return new URL(request.url).origin;
  } catch {
    return "http://localhost:3000";
  }
}
