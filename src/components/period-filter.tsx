import { Input } from "@/components/ui/input";
import { CalendarRange } from "lucide-react";

export type PeriodKey = "today" | "week" | "month" | "year" | "all" | "custom";

export interface PeriodValue {
  key: PeriodKey;
  from: string; // yyyy-mm-dd
  to: string; // yyyy-mm-dd
}

export const DEFAULT_PERIOD: PeriodValue = { key: "all", from: "", to: "" };

const PRESETS: { key: PeriodKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "week", label: "Weekly" },
  { key: "month", label: "Monthly" },
  { key: "year", label: "Annually" },
  { key: "all", label: "All Time" },
];

function startOf(key: PeriodKey): Date | null {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (key === "today") return d;
  if (key === "week") {
    d.setDate(d.getDate() - 6);
    return d;
  }
  if (key === "month") {
    d.setDate(d.getDate() - 29);
    return d;
  }
  if (key === "year") {
    d.setFullYear(d.getFullYear() - 1);
    return d;
  }
  return null;
}

/** Returns a predicate that tells whether an ISO timestamp is inside the period. */
export function periodMatcher(p: PeriodValue): (iso: string) => boolean {
  if (p.key === "custom") {
    const from = p.from ? new Date(p.from + "T00:00:00") : null;
    const to = p.to ? new Date(p.to + "T23:59:59.999") : null;
    return (iso) => {
      const d = new Date(iso);
      if (from && d < from) return false;
      if (to && d > to) return false;
      return true;
    };
  }
  const from = startOf(p.key);
  if (!from) return () => true;
  return (iso) => new Date(iso) >= from;
}

export function periodLabel(p: PeriodValue) {
  if (p.key === "custom") {
    if (p.from && p.to) return `${p.from} → ${p.to}`;
    if (p.from) return `From ${p.from}`;
    if (p.to) return `Until ${p.to}`;
    return "Custom range";
  }
  return PRESETS.find((x) => x.key === p.key)?.label ?? "All Time";
}

export function PeriodFilter({
  value,
  onChange,
}: {
  value: PeriodValue;
  onChange: (v: PeriodValue) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <CalendarRange className="h-4 w-4 text-muted-foreground flex-shrink-0" />
      {PRESETS.map((p) => (
        <button
          key={p.key}
          type="button"
          onClick={() => onChange({ key: p.key, from: "", to: "" })}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
            value.key === p.key
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary/80"
          }`}
        >
          {p.label}
        </button>
      ))}
      <div className="flex items-center gap-1.5">
        <Input
          type="date"
          value={value.from}
          onChange={(e) => onChange({ key: "custom", from: e.target.value, to: value.to })}
          className="h-8 w-[9.5rem] text-xs rounded-full px-3"
        />
        <span className="text-xs text-muted-foreground">to</span>
        <Input
          type="date"
          value={value.to}
          onChange={(e) => onChange({ key: "custom", from: value.from, to: e.target.value })}
          className="h-8 w-[9.5rem] text-xs rounded-full px-3"
        />
      </div>
    </div>
  );
}
