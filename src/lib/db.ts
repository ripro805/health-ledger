// Thin client-side query builder with a Supabase-like API, backed by our
// own Neon-powered server functions.
import { dbExec, nextReceiptNumber } from "./data.functions";
import type { DbRequest, Filter, TableName } from "./db.types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Result<T> = { data: T; error: Error | null; count?: number };

/** Server-fn serialization revives timestamps as Date objects; app code expects ISO strings. */
function normalize(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = normalize(v);
    return out;
  }
  return value;
}

async function run<T>(req: DbRequest): Promise<Result<T>> {
  try {
    const res = await dbExec({ data: req });
    return { data: normalize(res.data) as T, error: null, count: res.count };
  } catch (e) {
    return { data: null as T, error: e instanceof Error ? e : new Error(String(e)) };
  }
}

class Query<T = any> implements PromiseLike<Result<T>> {
  private req: DbRequest;

  constructor(req: DbRequest) {
    this.req = req;
  }

  private filter(col: string, op: Filter["op"], value: unknown) {
    this.req.filters = [...(this.req.filters ?? []), { col, op, value }];
    return this;
  }

  eq(col: string, value: unknown) {
    return this.filter(col, "eq", value);
  }
  neq(col: string, value: unknown) {
    return this.filter(col, "neq", value);
  }
  in(col: string, value: unknown[]) {
    return this.filter(col, "in", value);
  }
  ilike(col: string, value: string) {
    return this.filter(col, "ilike", value);
  }
  gte(col: string, value: unknown) {
    return this.filter(col, "gte", value);
  }
  lte(col: string, value: unknown) {
    return this.filter(col, "lte", value);
  }

  select(select: string, opts?: { count?: "exact"; head?: boolean }) {
    this.req.select = select;
    if (opts?.count) this.req.count = true;
    if (opts?.head) this.req.head = true;
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.req.order = { col, ascending: opts?.ascending ?? true };
    return this;
  }

  limit(n: number) {
    this.req.limit = n;
    return this;
  }

  single() {
    this.req.single = "one";
    return this as unknown as Query<T>;
  }

  maybeSingle() {
    this.req.single = "maybe";
    return this as unknown as Query<T>;
  }

  then<R1 = Result<T>, R2 = never>(
    onfulfilled?: ((value: Result<T>) => R1 | PromiseLike<R1>) | null,
    onrejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null,
  ): PromiseLike<R1 | R2> {
    return run<T>(this.req).then(onfulfilled, onrejected);
  }
}

class Table {
  constructor(private table: TableName) {}

  select(select: string, opts?: { count?: "exact"; head?: boolean }) {
    return new Query<any>({ table: this.table, action: "select" }).select(select, opts);
  }

  insert(values: Record<string, unknown> | Record<string, unknown>[]) {
    return new Query<any>({
      table: this.table,
      action: "insert",
      values: Array.isArray(values) ? values : [values],
    });
  }

  upsert(values: Record<string, unknown> | Record<string, unknown>[], opts?: { onConflict?: string | string[]; ignoreDuplicates?: boolean }) {
    return new Query<any>({
      table: this.table,
      action: "upsert",
      values: Array.isArray(values) ? values : [values],
      upsertOptions: opts,
    });
  }

  update(set: Record<string, unknown>) {
    return new Query<any>({ table: this.table, action: "update", set });
  }

  delete() {
    return new Query<any>({ table: this.table, action: "delete" });
  }
}

export const db = {
  from(table: TableName) {
    return new Table(table);
  },
  async rpc(name: "next_receipt_number") {
    try {
      if (name !== "next_receipt_number") throw new Error(`Unknown function ${name}`);
      const data = await nextReceiptNumber();
      return { data, error: null };
    } catch (e) {
      return { data: null, error: e instanceof Error ? e : new Error(String(e)) };
    }
  },
};
