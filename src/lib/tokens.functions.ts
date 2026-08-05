import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { sendEmail } from "./email.server";

function randHex(len = 32) {
  const bytes = crypto.getRandomValues(new Uint8Array(len / 2));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function ensureTokensTable(sql: any) {
  await sql`
    CREATE TABLE IF NOT EXISTS public.auth_tokens (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL,
      token TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      used BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `;
}

export const requestActivation = createServerFn({ method: "POST" })
  .inputValidator((d: { email: string }) => z.object({ email: z.string().email() }).parse(d))
  .handler(async ({ data }) => {
    const { getSql } = await import("./db.server");
    const sql = getSql();
    await ensureTokensTable(sql);
    const email = data.email.trim().toLowerCase();
    const rows = (await sql`SELECT id, name, status FROM app_users WHERE lower(email) = ${email}`) as {
      id: string;
      name: string;
      status: string;
    }[];
    if (!rows[0]) throw new Error("No account with that email");
    const user = rows[0];
    if (user.status === "active") return { ok: true, message: "Account already active" };
    const token = randHex(64);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(); // 24h
    await sql`INSERT INTO auth_tokens (user_id, token, type, expires_at) VALUES (${user.id}, ${token}, 'activation', ${expiresAt})`;

    const link = `${process.env.SITE_ORIGIN || "http://localhost:5173"}/activate?token=${token}`;
    await sendEmail({
      to: email,
      subject: "Activate your KDC account",
      html: `<p>Hello ${user.name || "user"},</p>
        <p>Click the link below to activate your account:</p>
        <p><a href="${link}">Activate account</a></p>
        <p>This link expires in 24 hours.</p>`,
    });
    return { ok: true };
  });

export const activateAccount = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string }) => z.object({ token: z.string().min(10) }).parse(d))
  .handler(async ({ data }) => {
    const { getSql } = await import("./db.server");
    const { hashPassword } = await import("./auth.server");
    const sql = getSql();
    await ensureTokensTable(sql);
    const rows = (await sql`SELECT * FROM auth_tokens WHERE token = ${data.token} AND type = 'activation' AND used = false`) as any[];
    const t = rows[0];
    if (!t) throw new Error("Invalid or expired token");
    if (new Date(t.expires_at) < new Date()) throw new Error("Token expired");
    await sql`UPDATE app_users SET status = 'active' WHERE id = ${t.user_id}`;
    await sql`UPDATE auth_tokens SET used = true WHERE id = ${t.id}`;
    return { ok: true };
  });

export const requestPasswordReset = createServerFn({ method: "POST" })
  .inputValidator((d: { email: string }) => z.object({ email: z.string().email() }).parse(d))
  .handler(async ({ data }) => {
    const { getSql } = await import("./db.server");
    const sql = getSql();
    await ensureTokensTable(sql);
    const email = data.email.trim().toLowerCase();
    const rows = (await sql`SELECT id, name FROM app_users WHERE lower(email) = ${email}`) as {
      id: string;
      name: string;
    }[];
    if (!rows[0]) throw new Error("No account with that email");
    const user = rows[0];
    const token = randHex(64);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60).toISOString(); // 1h
    await sql`INSERT INTO auth_tokens (user_id, token, type, expires_at) VALUES (${user.id}, ${token}, 'reset', ${expiresAt})`;
    const link = `${process.env.SITE_ORIGIN || "http://localhost:5173"}/reset-password?token=${token}`;
    await sendEmail({
      to: email,
      subject: "Reset your KDC password",
      html: `<p>Hello ${user.name || "user"},</p>
        <p>Click the link below to set a new password:</p>
        <p><a href="${link}">Reset password</a></p>
        <p>This link expires in 1 hour.</p>`,
    });
    return { ok: true };
  });

export const resetPassword = createServerFn({ method: "POST" })
  .inputValidator((d: { token: string; password: string }) =>
    z.object({ token: z.string().min(10), password: z.string().min(6) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { getSql } = await import("./db.server");
    const { hashPassword } = await import("./auth.server");
    const sql = getSql();
    await ensureTokensTable(sql);
    const rows = (await sql`SELECT * FROM auth_tokens WHERE token = ${data.token} AND type = 'reset' AND used = false`) as any[];
    const t = rows[0];
    if (!t) throw new Error("Invalid or expired token");
    if (new Date(t.expires_at) < new Date()) throw new Error("Token expired");
    const hash = await hashPassword(data.password);
    await sql`UPDATE app_users SET password_hash = ${hash} WHERE id = ${t.user_id}`;
    await sql`UPDATE auth_tokens SET used = true WHERE id = ${t.id}`;
    return { ok: true };
  });
