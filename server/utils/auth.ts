import { createHmac, timingSafeEqual } from "node:crypto";
import { getCookie, setCookie, deleteCookie } from "h3";
import type { H3Event } from "h3";

const COOKIE_NAME = "csm_admin";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function secret(): string {
  return (
    process.env.NUXT_ADMIN_SESSION_SECRET ||
    process.env.NUXT_ADMIN_PASSWORD ||
    "csm-dev-secret"
  );
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("hex");
}

export function createSessionToken(): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = `admin.${exp}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const payload = `${parts[0]}.${parts[1]}`;
  const expected = sign(payload);
  const a = Buffer.from(parts[2] ?? "");
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  const exp = Number(parts[1]);
  return Number.isFinite(exp) && exp > Date.now();
}

export function isAdminAuthed(event: H3Event): boolean {
  // Dev bypass
  if (process.env.NUXT_ADMIN_AUTH_DISABLED === "1" || process.env.NODE_ENV === "development") {
    return true;
  }
  const token = getCookie(event, COOKIE_NAME);
  return verifySessionToken(token);
}

export function setAdminSession(event: H3Event) {
  setCookie(event, COOKIE_NAME, createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export function clearAdminSession(event: H3Event) {
  deleteCookie(event, COOKIE_NAME, { path: "/" });
}

export function checkPassword(input: string): boolean {
  const expected = process.env.NUXT_ADMIN_PASSWORD;
  if (!expected) {
    // No password configured: only allow in dev / auth-disabled mode
    return process.env.NUXT_ADMIN_AUTH_DISABLED === "1" || process.env.NODE_ENV === "development";
  }
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
