// Server-only Neon Postgres access layer.
// Implements a tiny, whitelisted PostgREST-like query builder so the app's
// existing query shapes keep working without a hosted Data API.
import { neon } from "@neondatabase/serverless";

export function getSql() {
  const url = process.env["DATABASE_URL"];
  if (!url) throw new Error("Missing DATABASE_URL");
  return neon(url);
}

/** Dates/BigInt are not JSON-safe across the server-fn boundary. */
export function toJsonSafe(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "bigint") return Number(value);
  if (Array.isArray(value)) return value.map(toJsonSafe);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = toJsonSafe(v);
    return out;
  }
  return value;
}

type Relation = {
  table: TableName;
  type: "one" | "many";
  /** column on the child table that points at the parent */
  fk: string;
  /** column on the parent side used for the join */
  parentCol: string;
};

type TableDef = {
  cols: string[];
  relations: Record<string, Relation>;
  /** operations restricted to super_admin */
  adminOnly: Array<"insert" | "update" | "delete">;
};

export type TableName =
  | "doctors"
  | "tests"
  | "patients"
  | "receipts"
  | "receipt_items"
  | "payments";

export const SCHEMA: Record<TableName, TableDef> = {
  doctors: {
    cols: ["id", "doctor_name", "doctor_name_key", "created_at"],
    relations: {
      patients: { table: "patients", type: "many", fk: "doctor_id", parentCol: "id" },
    },
    adminOnly: ["update", "delete"],
  },
  tests: {
    cols: ["id", "test_name", "price", "description", "allow_discount", "status", "created_at"],
    relations: {},
    adminOnly: ["insert", "update", "delete"],
  },
  patients: {
    cols: ["id", "patient_name", "phone", "age", "gender", "address", "doctor_id", "created_at"],
    relations: {
      doctors: { table: "doctors", type: "one", fk: "id", parentCol: "doctor_id" },
      receipts: { table: "receipts", type: "many", fk: "patient_id", parentCol: "id" },
    },
    adminOnly: ["delete"],
  },
  receipts: {
    cols: [
      "id",
      "receipt_number",
      "patient_id",
      "subtotal",
      "discount_percentage",
      "discount_amount",
      "grand_total",
      "paid_amount",
      "due_amount",
      "payment_status",
      "created_by",
      "created_at",
    ],
    relations: {
      patients: { table: "patients", type: "one", fk: "id", parentCol: "patient_id" },
      receipt_items: { table: "receipt_items", type: "many", fk: "receipt_id", parentCol: "id" },
      payments: { table: "payments", type: "many", fk: "receipt_id", parentCol: "id" },
    },
    adminOnly: ["delete"],
  },
  receipt_items: {
    cols: ["id", "receipt_id", "test_id", "test_name", "price", "allow_discount"],
    relations: {},
    adminOnly: ["delete"],
  },
  payments: {
    cols: ["id", "receipt_id", "amount", "payment_date", "received_by"],
    relations: {},
    adminOnly: ["update", "delete"],
  },
};

export type Filter = { col: string; op: "eq" | "neq" | "in" | "ilike" | "gte" | "lte"; value: unknown };

export type DbRequest = {
  table: TableName;
  action: "select" | "insert" | "update" | "delete" | "upsert";
  select?: string;
  count?: boolean;
  head?: boolean;
  filters?: Filter[];
  order?: { col: string; ascending: boolean };
  limit?: number;
  values?: Record<string, unknown>[];
  set?: Record<string, unknown>;
  upsertOptions?: { onConflict?: string | string[]; ignoreDuplicates?: boolean };
  single?: "one" | "maybe";
};

function def(table: string): TableDef {
  const d = SCHEMA[table as TableName];
  if (!d) throw new Error(`Unknown table: ${table}`);
  return d;
}

function assertCol(table: TableName, col: string) {
  if (!def(table).cols.includes(col)) throw new Error(`Unknown column ${table}.${col}`);
  return `"${col}"`;
}

/** Split "a,b,rel(c,d)" on top-level commas. */
function splitFields(sel: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of sel) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
}

function buildSelectList(table: TableName, sel: string, alias: string, aliasSeq: { n: number }): string {
  const d = def(table);
  const fields = splitFields(sel || "*");
  const parts: string[] = [];
  for (const f of fields) {
    if (f === "*") {
      parts.push(...d.cols.map((c) => `${alias}."${c}" AS "${c}"`));
      continue;
    }
    const m = /^([a-z_]+)\((.*)\)$/is.exec(f);
    if (m) {
      const relName = m[1]!;
      const rel = d.relations[relName];
      if (!rel) throw new Error(`Unknown relation ${table}.${relName}`);
      const childAlias = `t${aliasSeq.n++}`;
      const childSel = buildSelectList(rel.table, m[2]!, childAlias, aliasSeq);
      const join = `${childAlias}."${rel.fk}" = ${alias}."${rel.parentCol}"`;
      if (rel.type === "one") {
        parts.push(
          `(SELECT to_jsonb(x) FROM (SELECT ${childSel} FROM "${rel.table}" ${childAlias} WHERE ${join} LIMIT 1) x) AS "${relName}"`,
        );
      } else {
        parts.push(
          `(SELECT COALESCE(jsonb_agg(x), '[]'::jsonb) FROM (SELECT ${childSel} FROM "${rel.table}" ${childAlias} WHERE ${join}) x) AS "${relName}"`,
        );
      }
      continue;
    }
    parts.push(`${alias}.${assertCol(table, f)} AS "${f}"`);
  }
  return parts.join(", ");
}

function buildWhere(table: TableName, filters: Filter[] | undefined, params: unknown[], alias: string) {
  if (!filters?.length) return "";
  const clauses = filters.map((f) => {
    const col = `${alias}.${assertCol(table, f.col)}`;
    if (f.op === "in") {
      const arr = (f.value as unknown[]) ?? [];
      if (!arr.length) return "false";
      const ph = arr.map((v) => `$${params.push(v)}`).join(", ");
      return `${col} IN (${ph})`;
    }
    const opSql = { eq: "=", neq: "<>", ilike: "ILIKE", gte: ">=", lte: "<=" }[f.op];
    return `${col} ${opSql} $${params.push(f.value)}`;
  });
  return ` WHERE ${clauses.join(" AND ")}`;
}

export async function runDbRequest(req: DbRequest, ctx: { role: string }) {
  const d = def(req.table);
  const sql = getSql();
  const params: unknown[] = [];
  const alias = "t0";

  const writeAction = req.action === "upsert" ? "insert" : req.action;
  if (req.action !== "select" && d.adminOnly.includes(writeAction as "insert" | "update" | "delete") && ctx.role !== "super_admin") {
    throw new Error("Forbidden: admin only");
  }

  if (req.action === "select") {
    if (req.count && req.head) {
      const where = buildWhere(req.table, req.filters, params, alias);
      const rows = (await sql.query(
        `SELECT count(*)::int AS count FROM "${req.table}" ${alias}${where}`,
        params,
      )) as { count: number }[];
      return { data: null, count: rows[0]?.count ?? 0 };
    }
    const seq = { n: 1 };
    const list = buildSelectList(req.table, req.select ?? "*", alias, seq);
    const where = buildWhere(req.table, req.filters, params, alias);
    let q = `SELECT ${list} FROM "${req.table}" ${alias}${where}`;
    if (req.order) q += ` ORDER BY ${alias}.${assertCol(req.table, req.order.col)} ${req.order.ascending ? "ASC" : "DESC"}`;
    if (req.limit) q += ` LIMIT ${Math.min(5000, Math.floor(req.limit))}`;
    const rows = (await sql.query(q, params)) as Record<string, unknown>[];
    if (req.single) {
      if (!rows.length) {
        if (req.single === "one") throw new Error("No rows found");
        return { data: null, count: 0 };
      }
      return { data: rows[0], count: rows.length };
    }
    return { data: rows, count: rows.length };
  }

  if (req.action === "insert") {
    const values = req.values ?? [];
    if (!values.length) throw new Error("No values to insert");
    const cols = Object.keys(values[0]!).filter((c) => d.cols.includes(c));
    if (!cols.length) throw new Error("No valid columns to insert");
    const tuples = values
      .map((row) => `(${cols.map((c) => `$${params.push(row[c] ?? null)}`).join(", ")})`)
      .join(", ");
    const returning = (req.select && req.select !== "*"
      ? splitFields(req.select).filter((c) => d.cols.includes(c))
      : d.cols
    )
      .map((c) => `"${c}"`)
      .join(", ");
    const q = `INSERT INTO "${req.table}" (${cols.map((c) => `"${c}"`).join(", ")}) VALUES ${tuples} RETURNING ${returning}`;
    const rows = (await sql.query(q, params)) as Record<string, unknown>[];
    if (req.single) return { data: rows[0] ?? null, count: rows.length };
    return { data: rows, count: rows.length };
  }

  if (req.action === "upsert") {
    const values = req.values ?? [];
    if (!values.length) throw new Error("No values to upsert");
    const cols = Object.keys(values[0]!).filter((c) => d.cols.includes(c));
    if (!cols.length) throw new Error("No valid columns to upsert");

    const onConflict = req.upsertOptions?.onConflict;
    if (!onConflict) throw new Error("upsert requires onConflict target");
    const conflictCols = Array.isArray(onConflict) ? onConflict : [onConflict];
    const conflictSql = conflictCols.map((c) => assertCol(req.table, c)).join(", ");

    const tuples = values
      .map((row) => `(${cols.map((c) => `$${params.push(row[c] ?? null)}`).join(", ")})`)
      .join(", ");

    const returning = (req.select && req.select !== "*"
      ? splitFields(req.select).filter((c) => d.cols.includes(c))
      : d.cols
    )
      .map((c) => `"${c}"`)
      .join(", ");

    // Build DO UPDATE SET for non-conflict columns or DO NOTHING
    const ignore = !!req.upsertOptions?.ignoreDuplicates;
    let q = `INSERT INTO "${req.table}" (${cols.map((c) => `"${c}"`).join(", ")}) VALUES ${tuples} ON CONFLICT (${conflictSql}) `;
    if (ignore) {
      q += `DO NOTHING RETURNING ${returning}`;
    } else {
      // Update all columns except conflict target and id
      const updateCols = cols.filter((c) => !conflictCols.includes(c) && c !== "id");
      if (updateCols.length === 0) {
        q += `DO NOTHING RETURNING ${returning}`;
      } else {
        const sets = updateCols.map((c) => `"${c}" = EXCLUDED."${c}"`).join(", ");
        q += `DO UPDATE SET ${sets} RETURNING ${returning}`;
      }
    }

    const rows = (await sql.query(q, params)) as Record<string, unknown>[];
    if (req.single) return { data: rows[0] ?? null, count: rows.length };
    return { data: rows, count: rows.length };
  }

  if (req.action === "update") {
    const set = req.set ?? {};
    const cols = Object.keys(set).filter((c) => d.cols.includes(c) && c !== "id");
    if (!cols.length) throw new Error("Nothing to update");
    const assignments = cols.map((c) => `"${c}" = $${params.push(set[c] ?? null)}`).join(", ");
    const where = buildWhere(req.table, req.filters, params, `"${req.table}"`);
    if (!where) throw new Error("Refusing unfiltered update");
    const q = `UPDATE "${req.table}" SET ${assignments}${where} RETURNING "id"`;
    const rows = (await sql.query(q, params)) as Record<string, unknown>[];
    return { data: rows, count: rows.length };
  }

  // delete
  const where = buildWhere(req.table, req.filters, params, `"${req.table}"`);
  if (!where) throw new Error("Refusing unfiltered delete");
  const q = `DELETE FROM "${req.table}"${where} RETURNING "id"`;
  const rows = (await sql.query(q, params)) as Record<string, unknown>[];
  return { data: rows, count: rows.length };
}
