// Server-only authentication helpers backed by Neon Postgres.
import { useSession } from "@tanstack/react-start/server";
import { getSql } from "./db.server";

export type AppRole = "super_admin" | "receptionist";

export type SessionData = {
  userId?: string;
  email?: string;
  name?: string;
  role?: AppRole;
};

const enc = new TextEncoder();

function toHex(buf: ArrayBuffer | Uint8Array) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

const ITERATIONS = 100_000;

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
    key,
    256,
  );
  return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${toHex(bits)}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, iterStr, saltHex, hashHex] = stored.split("$");
  if (scheme !== "pbkdf2" || !iterStr || !saltHex || !hashHex) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: fromHex(saltHex), iterations: Number(iterStr), hash: "SHA-256" },
    key,
    256,
  );
  const computed = toHex(bits);
  if (computed.length !== hashHex.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i++) diff |= computed.charCodeAt(i) ^ hashHex.charCodeAt(i);
  return diff === 0;
}

export function sessionConfig() {
  const password = process.env["SESSION_SECRET"];
  if (!password) throw new Error("Missing SESSION_SECRET");
  return {
    password,
    name: "kdc-session",
    maxAge: 60 * 60 * 24 * 14,
  };
}

export async function getAppSession() {
  return useSession<SessionData>(sessionConfig());
}

/** Returns the current user or throws. Also re-checks the account is still active. */
export async function requireUser() {
  const session = await getAppSession();
  const userId = session.data?.userId;
  if (!userId) throw new Error("Unauthorized");
  const sql = getSql();
  const rows = (await sql`SELECT id, email, name, role, status FROM app_users WHERE id = ${userId}`) as {
    id: string;
    email: string;
    name: string;
    role: AppRole;
    status: string;
  }[];
  const user = rows[0];
  if (!user || user.status !== "active") {
    await session.clear();
    throw new Error("Unauthorized");
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "super_admin") throw new Error("Forbidden");
  return user;
}
