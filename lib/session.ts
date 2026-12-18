// Signed session cookie: no database, no dependency.
// Token = "<expiry ms>.<HMAC-SHA256(user|expiry)>", keyed by SESSION_SECRET and stored httpOnly.
// Used by proxy.ts (every request) and by the server actions (defence in depth).
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "koya_ops_session";
export const SESSION_HOURS = 12;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET is missing or shorter than 32 characters.");
  return s;
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function createSessionToken(user: string) {
  const expires = Date.now() + SESSION_HOURS * 3600_000;
  return { token: `${expires}.${sign(`${user}|${expires}`)}`, expires: new Date(expires) };
}

export function isValidSession(token: string | undefined) {
  const user = process.env.DASHBOARD_USER;
  if (!token || !user) return false;
  const [exp, mac] = token.split(".");
  const expires = Number(exp);
  if (!mac || !Number.isFinite(expires) || expires < Date.now()) return false;
  try {
    return safeEqual(mac, sign(`${user}|${expires}`));
  } catch {
    return false;
  }
}

export function checkCredentials(user: string, password: string) {
  const u = process.env.DASHBOARD_USER;
  const p = process.env.DASHBOARD_PASSWORD;
  if (!u || !p) return false;
  // Evaluate both so timing does not reveal which field was wrong.
  const okUser = safeEqual(user, u);
  const okPass = safeEqual(password, p);
  return okUser && okPass;
}
