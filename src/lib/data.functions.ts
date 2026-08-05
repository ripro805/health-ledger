import { createServerFn } from "@tanstack/react-start";
import type { DbRequest } from "./db.types";

/** Generic, whitelisted data access for signed-in staff. */
export const dbExec = createServerFn({ method: "POST" })
  .inputValidator((d: DbRequest) => d)
  .handler(async ({ data }): Promise<{ data: unknown; count: number }> => {
    const { requireUser } = await import("./auth.server");
    const { runDbRequest } = await import("./db.server");
    const user = await requireUser();
    const res = await runDbRequest(data as never, { role: user.role });
    return { data: res.data as unknown, count: res.count };
  });


export const nextReceiptNumber = createServerFn({ method: "POST" }).handler(async () => {
  const { requireUser } = await import("./auth.server");
  const { getSql } = await import("./db.server");
  await requireUser();
  const sql = getSql();
  const rows = (await sql`SELECT next_receipt_number() AS n`) as { n: string }[];
  return rows[0]!.n;
});
