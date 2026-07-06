import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_EMAILS = [
  "theoh2026hyd@gmail.com",
  "ugadiharshavardhan@gmail.com",
  "videshthota889@gmail.com"
];

/** Primary admin inbox (legacy export) */
export const ADMIN_EMAIL = ADMIN_EMAILS[0];
const OTP_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const SESSION_COOKIE = "theoh_admin_session";

function getSecret() {
  return process.env.ADMIN_SESSION_SECRET || "theoh-dev-admin-secret-change-me";
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function isAuthorizedEmail(email) {
  return ADMIN_EMAILS.includes(normalizeEmail(email));
}

function getOtpStore() {
  if (!globalThis.__theohAdminOtpStore) {
    globalThis.__theohAdminOtpStore = new Map();
  }
  return globalThis.__theohAdminOtpStore;
}

export function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function storeOtp(email, otp) {
  const normalized = normalizeEmail(email);
  getOtpStore().set(normalized, {
    otp,
    expiresAt: Date.now() + OTP_TTL_MS
  });
}

export function verifyOtp(email, otp) {
  const normalized = normalizeEmail(email);
  const record = getOtpStore().get(normalized);

  if (!record) return false;
  if (Date.now() > record.expiresAt) {
    getOtpStore().delete(normalized);
    return false;
  }

  const isValid = record.otp === String(otp).trim();
  if (isValid) {
    getOtpStore().delete(normalized);
  }
  return isValid;
}

function signPayload(payload) {
  return crypto.createHmac("sha256", getSecret()).update(payload).digest("hex");
}

export function createSessionToken(email) {
  const normalized = normalizeEmail(email);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = `${normalized}:${expiresAt}`;
  const signature = signPayload(payload);
  return `${Buffer.from(payload).toString("base64url")}.${signature}`;
}

export function parseSessionToken(token) {
  if (!token || !token.includes(".")) return null;

  const [encodedPayload, signature] = token.split(".");
  const payload = Buffer.from(encodedPayload, "base64url").toString("utf8");

  if (signPayload(payload) !== signature) return null;

  const [email, expiresAtRaw] = payload.split(":");
  const expiresAt = parseInt(expiresAtRaw, 10);

  if (!email || !expiresAt || Date.now() > expiresAt) return null;
  if (!isAuthorizedEmail(email)) return null;

  return { email, expiresAt };
}

export async function setAdminSession(email) {
  const token = createSessionToken(email);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
  });
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return parseSessionToken(token);
}

export async function isAdminAuthenticated() {
  const session = await getAdminSession();
  return Boolean(session);
}

export { isAuthorizedEmail, normalizeEmail };
