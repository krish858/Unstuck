// Edge-safe JWT helpers (used by middleware and server code).
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "sq3_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export type Role = "student" | "faculty";
export type Session = { id: string; name: string; role: Role };

const secret = () => {
  const s = process.env.JWT_SECRET;
  // A known default secret on a live site would let anyone forge a faculty session.
  if (!s && process.env.NODE_ENV === "production") throw new Error("JWT_SECRET is not set");
  return new TextEncoder().encode(s || "dev-only-secret-change-me");
};

export async function signSession(s: Session) {
  return new SignJWT({ name: s.name, role: s.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(s.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secret());
}

export async function verifySession(token?: string | null): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub) return null;
    return { id: payload.sub, name: String(payload.name), role: payload.role as Role };
  } catch {
    return null;
  }
}
