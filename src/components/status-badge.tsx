import { cn } from "@/lib/utils";

interface Props {
  status: string;
  className?: string;
}
export function StatusBadge({ status, className }: Props) {
  const s = status.toLowerCase();
  const map: Record<string, { label: string; classes: string; dot: string }> = {
    paid: {
      label: "Paid",
      classes: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      dot: "bg-emerald-500",
    },
    partial: {
      label: "Partial",
      classes: "bg-amber-50 text-amber-700 border border-amber-200",
      dot: "bg-amber-500",
    },
    unpaid: {
      label: "Unpaid",
      classes: "bg-red-50 text-red-700 border border-red-200",
      dot: "bg-red-500",
    },
  };
  const c = map[s] ?? map.unpaid;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        c.classes,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full flex-shrink-0", c.dot)} />
      {c.label}
    </span>
  );
}
