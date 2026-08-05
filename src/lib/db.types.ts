export type TableName =
  | "doctors"
  | "tests"
  | "patients"
  | "receipts"
  | "receipt_items"
  | "payments";

export type Filter = {
  col: string;
  op: "eq" | "neq" | "in" | "ilike" | "gte" | "lte";
  value: unknown;
};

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

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export type DbResult = { data: Json; count: number };
