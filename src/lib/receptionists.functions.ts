import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const listReceptionists = createServerFn({ method: "GET" }).handler(async () => {
  const { requireAdmin } = await import("./auth.server");
  const { getSql } = await import("./db.server");
  await requireAdmin();
  const sql = getSql();
  const rows = (await sql`SELECT id, name, email, status, role, created_at
    FROM app_users ORDER BY created_at DESC`) as {
    id: string;
    name: string;
    email: string;
    status: string;
    role: string;
    created_at: string;
  }[];
  return rows.map((r) => ({ ...r, created_at: String(r.created_at) }));
});

export const createReceptionist = createServerFn({ method: "POST" })
  .inputValidator((d: { name: string; email: string; password: string }) =>
    z
      .object({ name: z.string().min(1), email: z.string().email(), password: z.string().min(6) })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { requireAdmin, hashPassword } = await import("./auth.server");
    const { getSql } = await import("./db.server");
    await requireAdmin();
    const sql = getSql();
    const email = data.email.trim().toLowerCase();
    const existing = (await sql`SELECT id FROM app_users WHERE lower(email) = ${email}`) as {
      id: string;
    }[];
    if (existing.length) throw new Error("An account with this email already exists");
    const hash = await hashPassword(data.password);
    const rows = (await sql`INSERT INTO app_users (email, password_hash, name, role)
      VALUES (${email}, ${hash}, ${data.name.trim()}, 'receptionist') RETURNING id`) as {
      id: string;
    }[];
    return { id: rows[0]!.id };
  });

export const resetReceptionistPassword = createServerFn({ method: "POST" })
  .inputValidator((d: { userId: string; password: string }) =>
    z.object({ userId: z.string().uuid(), password: z.string().min(6) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { requireAdmin, hashPassword } = await import("./auth.server");
    const { getSql } = await import("./db.server");
    await requireAdmin();
    const sql = getSql();
    const hash = await hashPassword(data.password);
    await sql`UPDATE app_users SET password_hash = ${hash} WHERE id = ${data.userId}`;
    return { ok: true };
  });

export const setReceptionistStatus = createServerFn({ method: "POST" })
  .inputValidator((d: { userId: string; status: "active" | "inactive" }) =>
    z.object({ userId: z.string().uuid(), status: z.enum(["active", "inactive"]) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("./auth.server");
    const { getSql } = await import("./db.server");
    const admin = await requireAdmin();
    if (admin.id === data.userId) throw new Error("Cannot change your own status");
    const sql = getSql();
    await sql`UPDATE app_users SET status = ${data.status} WHERE id = ${data.userId}`;
    return { ok: true };
  });

export const deleteReceptionist = createServerFn({ method: "POST" })
  .inputValidator((d: { userId: string }) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("./auth.server");
    const { getSql } = await import("./db.server");
    const admin = await requireAdmin();
    if (admin.id === data.userId) throw new Error("Cannot delete yourself");
    const sql = getSql();
    await sql`DELETE FROM app_users WHERE id = ${data.userId} AND role <> 'super_admin'`;
    return { ok: true };
  });
