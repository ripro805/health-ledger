import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { money, shortDate, dateTime } from "@/lib/format";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Eye,
  Printer,
  DollarSign,
  History,
  Loader2,
  Search,
  FileText,
  Filter,
  FlaskConical,
} from "lucide-react";
import {
  PeriodFilter,
  periodMatcher,
  DEFAULT_PERIOD,
  type PeriodValue,
} from "@/components/period-filter";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/receipts/")({
  component: ReceiptsList,
  head: () => ({ meta: [{ title: "Receipts — Kanti Diagnostic Centre" }] }),
});

function ReceiptsList() {
  const [q, setQ] = useState("");
  const [statuses, setStatuses] = useState<string[]>([]);
  const [period, setPeriod] = useState<PeriodValue>(DEFAULT_PERIOD);
  const [testNames, setTestNames] = useState<string[]>([]);
  const [testSearch, setTestSearch] = useState("");
  const qc = useQueryClient();

  const { data: allTests = [] } = useQuery({
    queryKey: ["tests-filter"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tests").select("id,test_name").order("test_name");
      if (error) throw error;
      return data as { id: string; test_name: string }[];
    },
  });

  const { data = [], isLoading } = useQuery({
    queryKey: ["receipts", q, statuses, period, testNames],
    queryFn: async () => {
      let query = supabase
        .from("receipts")
        .select(
          "id,receipt_number,grand_total,paid_amount,due_amount,payment_status,created_at,receipt_items(test_name),patients(patient_name,phone,doctors(doctor_name))",
        )
        .order("created_at", { ascending: false })
        .limit(500);
      if (statuses.length) query = query.in("payment_status", statuses);
      const { data, error } = await query;
      if (error) throw error;
      let rows = data as unknown as ReceiptRow[];
      const inPeriod = periodMatcher(period);
      rows = rows.filter((r) => inPeriod(r.created_at));
      if (testNames.length) {
        const wanted = new Set(testNames.map((t) => t.toLowerCase()));
        rows = rows.filter((r) =>
          (r.receipt_items ?? []).some((i) => wanted.has(i.test_name.toLowerCase())),
        );
      }
      const s = q.trim().toLowerCase();
      if (s) {
        rows = rows.filter(
          (r) =>
            r.receipt_number.toLowerCase().includes(s) ||
            r.patients?.patient_name?.toLowerCase().includes(s) ||
            r.patients?.phone?.includes(s) ||
            r.patients?.doctors?.doctor_name?.toLowerCase().includes(s),
        );
      }
      return rows;
    },
  });

  const [payTarget, setPayTarget] = useState<ReceiptRow | null>(null);
  const statusFilters = [
    { value: "paid", label: "Paid" },
    { value: "partial", label: "Partial" },
    { value: "unpaid", label: "Unpaid" },
  ];

  const toggle = (arr: string[], v: string) =>
    arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];

  const visibleTests = allTests.filter((t) =>
    t.test_name.toLowerCase().includes(testSearch.trim().toLowerCase()),
  );

  const activeFilters = statuses.length + testNames.length + (period.key === "all" ? 0 : 1);

  return (
    <div className="p-4 md:p-6 space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Receipts</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Search and manage all patient receipts.
          </p>
        </div>
        <Button asChild>
          <Link to="/new-receipt">
            <FileText className="h-4 w-4" />
            New Receipt
          </Link>
        </Button>
      </div>

      {/* Search & Filters */}
      <div className="bg-card rounded-2xl border border-border p-4 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by patient, phone, receipt number, or doctor…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Status Filter Chips (multi-select) */}
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <button
              onClick={() => setStatuses([])}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
                statuses.length === 0
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary/80"
              }`}
            >
              All
            </button>
            {statusFilters.map((f) => (
              <button
                key={f.value}
                onClick={() => setStatuses((s) => toggle(s, f.value))}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
                  statuses.includes(f.value)
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary/80"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Period Filter */}
        <PeriodFilter value={period} onChange={setPeriod} />

        {/* Test Name Filter (multi-select) */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <FlaskConical className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Tests {testNames.length > 0 ? `(${testNames.length} selected)` : ""}
            </span>
            <Input
              placeholder="Search tests…"
              value={testSearch}
              onChange={(e) => setTestSearch(e.target.value)}
              className="h-8 max-w-[16rem] text-xs rounded-full px-3"
            />
            {activeFilters > 0 && (
              <button
                onClick={() => {
                  setStatuses([]);
                  setTestNames([]);
                  setTestSearch("");
                  setPeriod(DEFAULT_PERIOD);
                }}
                className="ml-auto text-xs font-semibold text-primary hover:underline"
              >
                Clear all filters
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
            {visibleTests.length === 0 ? (
              <span className="text-xs text-muted-foreground">No tests found</span>
            ) : (
              visibleTests.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTestNames((s) => toggle(s, t.test_name))}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-all duration-150 ${
                    testNames.includes(t.test_name)
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                      : "bg-secondary text-muted-foreground border-transparent hover:text-foreground"
                  }`}
                >
                  {t.test_name}
                </button>
              ))
            )}
          </div>
        </div>
      </div>


      {/* Table */}
      <div className="bg-card rounded-2xl border border-border shadow-[var(--shadow-card)] overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr_auto_auto_auto_auto_auto] gap-0 bg-secondary/40 border-b border-border px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:grid">
          <div>Receipt</div>
          <div className="px-2">Date</div>
          <div className="px-2">Patient</div>
          <div className="px-2">Phone</div>
          <div className="px-2">Doctor</div>
          <div className="px-2 text-right">Total</div>
          <div className="px-2 text-right">Paid</div>
          <div className="px-2 text-right">Due</div>
          <div className="px-2">Status</div>
          <div className="text-right">Actions</div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="p-8 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 skeleton rounded-xl" />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && data.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
            <div className="h-16 w-16 rounded-2xl bg-secondary flex items-center justify-center">
              <FileText className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <div>
              <div className="font-semibold text-foreground">No receipts found</div>
              <div className="text-sm text-muted-foreground mt-1">
                Try adjusting your search or filter criteria.
              </div>
            </div>
          </div>
        )}

        {/* Rows */}
        {!isLoading && data.length > 0 && (
          <div className="divide-y divide-border/50">
            {data.map((r, idx) => (
              <div
                key={r.id}
                className={`group flex flex-col md:grid md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_auto_auto_auto_auto] gap-1 md:gap-0 px-6 py-3.5 hover:bg-secondary/30 transition-colors duration-100 ${idx % 2 === 1 ? "bg-secondary/10" : ""}`}
              >
                {/* Mobile label layout + desktop grid */}
                <div className="font-mono text-xs text-primary font-semibold md:self-center">
                  {r.receipt_number}
                </div>
                <div className="text-xs text-muted-foreground md:self-center md:px-2">
                  {shortDate(r.created_at)}
                </div>
                <div className="font-medium text-sm md:self-center md:px-2">
                  {r.patients?.patient_name}
                </div>
                <div className="text-xs text-muted-foreground md:self-center md:px-2">
                  {r.patients?.phone}
                </div>
                <div className="text-xs text-muted-foreground md:self-center md:px-2">
                  {r.patients?.doctors?.doctor_name}
                </div>
                <div className="text-right tabular-nums text-sm font-semibold md:self-center md:px-2">
                  {money(r.grand_total)}
                </div>
                <div className="text-right tabular-nums text-sm text-emerald-600 font-medium md:self-center md:px-2">
                  {money(r.paid_amount)}
                </div>
                <div className="text-right tabular-nums text-sm text-red-500 font-medium md:self-center md:px-2">
                  {money(r.due_amount)}
                </div>
                <div className="md:self-center md:px-2">
                  <StatusBadge status={r.payment_status} />
                </div>
                <div className="flex gap-1 justify-end md:self-center">
                  <Button asChild size="icon" variant="ghost" title="View" className="h-8 w-8">
                    <Link to="/receipts/$id" params={{ id: r.id }}>
                      <Eye className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button asChild size="icon" variant="ghost" title="Print" className="h-8 w-8">
                    <Link to="/receipts/$id" params={{ id: r.id }} search={{ print: 1 }}>
                      <Printer className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  {r.due_amount > 0 && (
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Receive Payment"
                      className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                      onClick={() => setPayTarget(r)}
                    >
                      <DollarSign className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Count Footer */}
        {!isLoading && data.length > 0 && (
          <div className="border-t border-border px-6 py-3 text-xs text-muted-foreground bg-secondary/20">
            Showing {data.length} receipt{data.length !== 1 ? "s" : ""}
          </div>
        )}
      </div>

      <ReceivePaymentDialog
        target={payTarget}
        onClose={() => setPayTarget(null)}
        onDone={() => qc.invalidateQueries({ queryKey: ["receipts"] })}
      />
    </div>
  );
}

interface ReceiptRow {
  id: string;
  receipt_number: string;
  grand_total: number;
  paid_amount: number;
  due_amount: number;
  payment_status: string;
  created_at: string;
  receipt_items?: { test_name: string }[];
  patients: { patient_name: string; phone: string; doctors: { doctor_name: string } | null } | null;
}

export function ReceivePaymentDialog({
  target,
  onClose,
  onDone,
}: {
  target: ReceiptRow | null;
  onClose: () => void;
  onDone?: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const { data: session } = useSession();
  const { data: history = [] } = useQuery({
    queryKey: ["payments", target?.id],
    enabled: !!target,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("id,amount,payment_date")
        .eq("receipt_id", target!.id)
        .order("payment_date");
      if (error) throw error;
      return data as { id: string; amount: number; payment_date: string }[];
    },
  });

  async function submit() {
    const a = parseFloat(amount);
    if (!a || a <= 0) return toast.error("Enter a valid amount");
    if (target && a > target.due_amount) return toast.error("Cannot exceed due amount");
    setSaving(true);
    const { error } = await supabase
      .from("payments")
      .insert({ receipt_id: target!.id, amount: a, received_by: session?.user?.id ?? null });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Payment received");
    setAmount("");
    onDone?.();
    onClose();
  }

  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-emerald-50 flex items-center justify-center">
              <DollarSign className="h-4 w-4 text-emerald-600" />
            </div>
            Receive Payment
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Receipt Summary */}
          <div className="grid grid-cols-3 gap-3">
            {[
              {
                label: "Grand Total",
                value: money(target?.grand_total ?? 0),
                color: "text-foreground",
              },
              { label: "Paid", value: money(target?.paid_amount ?? 0), color: "text-emerald-600" },
              { label: "Due", value: money(target?.due_amount ?? 0), color: "text-red-500" },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-secondary rounded-xl p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                  {label}
                </div>
                <div className={`font-bold tabular-nums ${color}`}>{value}</div>
              </div>
            ))}
          </div>

          <div>
            <Label className="mb-2 block text-sm font-semibold">Payment Amount</Label>
            <Input
              type="number"
              min={0}
              max={target?.due_amount ?? 0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount…"
            />
          </div>

          {/* Payment History */}
          {history.length > 0 && (
            <div className="rounded-xl border border-border overflow-hidden">
              <div className="px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b bg-secondary/50 text-muted-foreground">
                <History className="h-3.5 w-3.5" />
                Payment History
              </div>
              <ul className="divide-y divide-border/50">
                {history.map((h) => (
                  <li key={h.id} className="flex justify-between px-4 py-2.5 text-xs">
                    <span className="text-muted-foreground">{dateTime(h.payment_date)}</span>
                    <span className="font-semibold tabular-nums text-emerald-600">
                      {money(h.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Confirm Payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
