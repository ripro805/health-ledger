import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { money, shortDate, dateTime } from "@/lib/format";
import { toast } from "sonner";
import { Eye, Printer, DollarSign, History, Loader2 } from "lucide-react";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/receipts")({
  component: ReceiptsList,
  head: () => ({ meta: [{ title: "Receipts — MediBill" }] }),
});

function ReceiptsList() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("");
  const qc = useQueryClient();

  const { data = [], isLoading } = useQuery({
    queryKey: ["receipts", q, status],
    queryFn: async () => {
      let query = supabase
        .from("receipts")
        .select("id,receipt_number,grand_total,paid_amount,due_amount,payment_status,created_at,patients(patient_name,phone,doctors(doctor_name))")
        .order("created_at", { ascending: false })
        .limit(200);
      if (status) query = query.eq("payment_status", status);
      const { data, error } = await query;
      if (error) throw error;
      let rows = data as unknown as ReceiptRow[];
      const s = q.trim().toLowerCase();
      if (s) {
        rows = rows.filter((r) =>
          r.receipt_number.toLowerCase().includes(s) ||
          r.patients?.patient_name?.toLowerCase().includes(s) ||
          r.patients?.phone?.includes(s) ||
          r.patients?.doctors?.doctor_name?.toLowerCase().includes(s)
        );
      }
      return rows;
    },
  });

  const [payTarget, setPayTarget] = useState<ReceiptRow | null>(null);

  return (
    <div className="p-4 md:p-6 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Receipts & Patients</CardTitle>
          <CardDescription>Search by patient, phone, receipt number, or doctor.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-3">
            <div className="md:col-span-3"><Label className="mb-1 block">Search</Label><Input placeholder="e.g. DC-2026-000001 or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div>
              <Label className="mb-1 block">Status</Label>
              <select className="w-full h-9 rounded-md border border-input bg-background px-2 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">All</option><option value="paid">Paid</option><option value="partial">Partially paid</option><option value="unpaid">Unpaid</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Receipt</TableHead><TableHead>Date</TableHead>
                <TableHead>Patient</TableHead><TableHead>Phone</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead className="text-right">Total</TableHead><TableHead className="text-right">Paid</TableHead><TableHead className="text-right">Due</TableHead>
                <TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && <TableRow><TableCell colSpan={10} className="text-center py-8"><Loader2 className="h-4 w-4 animate-spin inline" /></TableCell></TableRow>}
              {!isLoading && data.length === 0 && <TableRow><TableCell colSpan={10} className="text-center py-10 text-sm text-muted-foreground">No receipts found</TableCell></TableRow>}
              {data.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs">{r.receipt_number}</TableCell>
                  <TableCell className="text-xs">{shortDate(r.created_at)}</TableCell>
                  <TableCell className="font-medium">{r.patients?.patient_name}</TableCell>
                  <TableCell className="text-xs">{r.patients?.phone}</TableCell>
                  <TableCell className="text-xs">{r.patients?.doctors?.doctor_name}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(r.grand_total)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(r.paid_amount)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(r.due_amount)}</TableCell>
                  <TableCell><StatusBadge status={r.payment_status} /></TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex gap-1">
                      <Button asChild size="icon" variant="ghost" title="View"><Link to="/receipts/$id" params={{ id: r.id }}><Eye className="h-4 w-4" /></Link></Button>
                      <Button asChild size="icon" variant="ghost" title="Print"><Link to="/receipts/$id" params={{ id: r.id }} search={{ print: 1 }}><Printer className="h-4 w-4" /></Link></Button>
                      {r.due_amount > 0 && <Button size="icon" variant="ghost" title="Receive Payment" onClick={() => setPayTarget(r)}><DollarSign className="h-4 w-4" /></Button>}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ReceivePaymentDialog target={payTarget} onClose={() => setPayTarget(null)} onDone={() => qc.invalidateQueries({ queryKey: ["receipts"] })} />
    </div>
  );
}

interface ReceiptRow {
  id: string; receipt_number: string; grand_total: number; paid_amount: number; due_amount: number;
  payment_status: string; created_at: string;
  patients: { patient_name: string; phone: string; doctors: { doctor_name: string } | null } | null;
}

export function ReceivePaymentDialog({ target, onClose, onDone }: { target: ReceiptRow | null; onClose: () => void; onDone?: () => void }) {
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const { data: session } = useSession();
  const { data: history = [] } = useQuery({
    queryKey: ["payments", target?.id],
    enabled: !!target,
    queryFn: async () => {
      const { data, error } = await supabase.from("payments").select("id,amount,payment_date").eq("receipt_id", target!.id).order("payment_date");
      if (error) throw error;
      return data as { id: string; amount: number; payment_date: string }[];
    },
  });

  async function submit() {
    const a = parseFloat(amount);
    if (!a || a <= 0) return toast.error("Enter a valid amount");
    if (target && a > target.due_amount) return toast.error("Cannot exceed due amount");
    setSaving(true);
    const { error } = await supabase.from("payments").insert({ receipt_id: target!.id, amount: a, received_by: session?.user?.id ?? null });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Payment received");
    setAmount(""); onDone?.(); onClose();
  }

  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Receive Payment — {target?.receipt_number}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div><div className="text-muted-foreground text-xs">Total</div><div className="font-semibold tabular-nums">{money(target?.grand_total ?? 0)}</div></div>
            <div><div className="text-muted-foreground text-xs">Paid</div><div className="font-semibold tabular-nums">{money(target?.paid_amount ?? 0)}</div></div>
            <div><div className="text-muted-foreground text-xs">Due</div><div className="font-semibold text-destructive tabular-nums">{money(target?.due_amount ?? 0)}</div></div>
          </div>
          <div>
            <Label className="mb-1 block">Amount</Label>
            <Input type="number" min={0} max={target?.due_amount ?? 0} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          {history.length > 0 && (
            <div className="rounded-md border">
              <div className="px-3 py-2 text-xs font-semibold flex items-center gap-2 border-b bg-muted/40"><History className="h-3.5 w-3.5" />Payment history</div>
              <ul className="divide-y">
                {history.map((h) => (
                  <li key={h.id} className="flex justify-between px-3 py-2 text-xs">
                    <span className="text-muted-foreground">{dateTime(h.payment_date)}</span>
                    <span className="font-semibold tabular-nums">{money(h.amount)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={saving}>{saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Receive</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
