import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "tata_christmas_session";

export type UserRole = "participant" | "admin";
export type TeamSlug = "friends" | "slow_dancing";

export interface SessionPayload {
  sub: string; // user id (UUID)
  x_handle: string;
  role: UserRole;
  team: TeamSlug | null;
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("Defina JWT_SECRET com pelo menos 16 caracteres no .env.local");
  }
  return new TextEncoder().encode(secret);
}

export function normalizeXHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

export function isValidXHandle(handle: string): boolean {
  return /^[a-z0-9_]{1,15}$/.test(handle);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await new SignJWT({
    x_handle: payload.x_handle,
    role: payload.role,
    team: payload.team,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(getJwtSecret());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14, // 14 dias
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub || typeof payload.x_handle !== "string") return null;

    return {
      sub: payload.sub,
      x_handle: payload.x_handle,
      role: payload.role as UserRole,
      team: (payload.team as TeamSlug | null) ?? null,
    };
  } catch {
    return null;
  }
}