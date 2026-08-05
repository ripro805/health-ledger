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
  action: "select" | "insert" | "update" | "delete";
  select?: string;
  count?: boolean;
  head?: boolean;
  filters?: Filter[];
  order?: { col: string; ascending: boolean };
  limit?: number;
  values?: Record<string, unknown>[];
  set?: Record<string, unknown>;
  single?: "one" | "maybe";
};

export type DbResult = { data: unknown; count: number };
