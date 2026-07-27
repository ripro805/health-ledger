import { cn } from "@/lib/utils";

interface Props { status: string; className?: string }
export function StatusBadge({ status, className }: Props) {
  const s = status.toLowerCase();
  const map: Record<string, { label: string; bg: string; text: string }> = {
    paid: { label: "Paid", bg: "bg-success/15", text: "text-success" },
    partial: { label: "Partial", bg: "bg-warning/20", text: "text-warning-foreground" },
    unpaid: { label: "Unpaid", bg: "bg-destructive/15", text: "text-destructive" },
  };
  const c = map[s] ?? map.unpaid;
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", c.bg, c.text, className)}>
      {c.label}
    </span>
  );
}
