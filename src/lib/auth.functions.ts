import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type AppRole = "super_admin" | "receptionist";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  role: AppRole;
} | null;

export const getCurrentUser = createServerFn({ method: "GET" }).handler(async (): Promise<CurrentUser> => {
  const { getAppSession, requireUser } = await import("./auth.server");
  const session = await getAppSession();
  if (!session.data?.userId) return null;
  try {
    const u = await requireUser();
    return { id: u.id, email: u.email, name: u.name, role: u.role };
  } catch {
    return null;
  }
});

export const signIn = createServerFn({ method: "POST" })
  .inputValidator((d: { email: string; password: string }) =>
    z.object({ email: z.string().email(), password: z.string().min(1) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { getSql } = await import("./db.server");
    const { verifyPassword, getAppSession } = await import("./auth.server");
    const sql = getSql();
    const email = data.email.trim().toLowerCase();
    const rows = (await sql`SELECT id, email, name, role, status, password_hash FROM app_users WHERE lower(email) = ${email}`) as {
      id: string;
      email: string;
      name: string;
      role: AppRole;
      status: string;
      password_hash: string;
    }[];
    const user = rows[0];
    if (!user || !(await verifyPassword(data.password, user.password_hash))) {
      throw new Error("Invalid email or password");
    }
    if (user.status !== "active") throw new Error("This account is disabled");
    const session = await getAppSession();
    await session.update({ userId: user.id, email: user.email, name: user.name, role: user.role });
    return { id: user.id, email: user.email, name: user.name, role: user.role };
  });

export const signUp = createServerFn({ method: "POST" })
  .inputValidator((d: { name: string; email: string; password: string }) =>
    z
      .object({ name: z.string().min(1), email: z.string().email(), password: z.string().min(6) })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { getSql } = await import("./db.server");
    const { hashPassword, getAppSession } = await import("./auth.server");
    const sql = getSql();
    const email = data.email.trim().toLowerCase();
    const existing = (await sql`SELECT id FROM app_users WHERE lower(email) = ${email}`) as {
      id: string;
    }[];
    if (existing.length) throw new Error("An account with this email already exists");
    const hash = await hashPassword(data.password);
    const rows = (await sql`INSERT INTO app_users (email, password_hash, name, role)
      VALUES (${email}, ${hash}, ${data.name.trim()}, 'receptionist')
      RETURNING id, email, name, role`) as {
      id: string;
      email: string;
      name: string;
      role: AppRole;
    }[];
    const user = rows[0]!;
    const session = await getAppSession();
    await session.update({ userId: user.id, email: user.email, name: user.name, role: user.role });
    return user;
  });

export const signOut = createServerFn({ method: "POST" }).handler(async () => {
  const { getAppSession } = await import("./auth.server");
  const session = await getAppSession();
  await session.clear();
  return { ok: true };
});

export const changeOwnPassword = createServerFn({ method: "POST" })
  .inputValidator((d: { currentPassword: string; newPassword: string }) =>
    z
      .object({ currentPassword: z.string().min(1), newPassword: z.string().min(6) })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { getSql } = await import("./db.server");
    const { requireUser, hashPassword, verifyPassword } = await import("./auth.server");
    const user = await requireUser();
    const sql = getSql();
    const rows = (await sql`SELECT password_hash FROM app_users WHERE id = ${user.id}`) as {
      password_hash: string;
    }[];
    if (!rows[0] || !(await verifyPassword(data.currentPassword, rows[0].password_hash))) {
      throw new Error("Current password is incorrect");
    }
    const hash = await hashPassword(data.newPassword);
    await sql`UPDATE app_users SET password_hash = ${hash} WHERE id = ${user.id}`;
    return { ok: true };
  });
