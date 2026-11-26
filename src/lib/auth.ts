import "server-only";
import { cookies } from "next/headers";
import { HttpError } from "./http";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession, verifySession, type Role, type Session } from "./session";

export async function getSession() {
  const jar = await cookies();
  return verifySession(jar.get(SESSION_COOKIE)?.value);
}

export async function requireUser(role?: Role): Promise<Session> {
  const s = await getSession();
  if (!s) throw new HttpError(401, "Please sign in");
  if (role && s.role !== role) throw new HttpError(403, "You don't have access to this");
  return s;
}

export async function setSessionCookie(s: Session) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signSession(s), {
    httpOnly: true,
    sameSite: "lax",
    // HTTPS-only cookies on Vercel automatically; elsewhere set COOKIE_SECURE=true behind HTTPS.
    secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : !!process.env.VERCEL,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}
