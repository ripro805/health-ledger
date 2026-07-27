import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { money, shortDate, dateTime, CENTER } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { Printer, FilePlus, ArrowLeft, DollarSign, History as HistoryIcon, Loader2, Stethoscope } from "lucide-react";
import { useState } from "react";
import { ReceivePaymentDialog } from "./receipts";
import { z } from "zod";

export const Route = createFileRoute("/_authenticated/receipts/$id")({
  component: ReceiptView,
  validateSearch: z.object({ print: z.coerce.number().optional() }),
  head: () => ({ meta: [{ title: "Receipt — MediBill" }] }),
});

interface ReceiptDetail {
  id: string; receipt_number: string; created_at: string;
  subtotal: number; discount_percentage: number; discount_amount: number;
  grand_total: number; paid_amount: number; due_amount: number; payment_status: string;
  patients: { patient_name: string; phone: string; age: number | null; gender: string | null; address: string | null; doctors: { doctor_name: string } | null } | null;
  receipt_items: { id: string; test_name: string; price: number }[];
  payments: { id: string; amount: number; payment_date: string }[];
}

function ReceiptView() {
  const { id } = Route.useParams();
  const { print } = Route.useSearch();
  const navigate = useNavigate();
  const [payOpen, setPayOpen] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["receipt", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("receipts")
        .select("*, patients(patient_name,phone,age,gender,address,doctors(doctor_name)), receipt_items(id,test_name,price), payments(id,amount,payment_date)")
        .eq("id", id).single();
      if (error) throw error;
      return data as unknown as ReceiptDetail;
    },
  });

  useEffect(() => {
    if (print && data) { setTimeout(() => window.print(), 400); }
  }, [print, data]);

  if (isLoading || !data) return <div className="p-10 text-center"><Loader2 className="h-6 w-6 animate-spin inline text-primary" /></div>;

  const status = data.payment_status;
  const stampLabel = status === "paid" ? "PAID" : status === "partial" ? "PARTIALLY PAID" : "UNPAID";
  const stampColor = status === "paid" ? "text-success" : status === "partial" ? "text-warning-foreground" : "text-destructive";

  return (
    <div className="p-4 md:p-6">
      <div className="no-print flex items-center gap-2 mb-4">
        <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/receipts" })}><ArrowLeft className="h-4 w-4 mr-1" /> Back</Button>
        <div className="ml-auto flex gap-2">
          {data.due_amount > 0 && <Button variant="outline" onClick={() => setPayOpen(true)}><DollarSign className="h-4 w-4 mr-1" /> Receive Payment</Button>}
          <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4 mr-1" /> Print / PDF</Button>
          <Button asChild><Link to="/new-receipt"><FilePlus className="h-4 w-4 mr-1" /> New Receipt</Link></Button>
        </div>
      </div>

      <div className="print-area mx-auto max-w-[820px] bg-white text-slate-900 shadow-card rounded-lg overflow-hidden">
        <div className="relative">
          <div className={"stamp " + stampColor}>{stampLabel}</div>

          <div className="p-8 border-b" style={{ background: "var(--gradient-primary)", color: "white" }}>
            <div className="flex items-start justify-between gap-6">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-white/15 grid place-items-center"><Stethoscope className="h-7 w-7" /></div>
                <div>
                  <div className="text-2xl font-bold leading-tight">{CENTER.name}</div>
                  <div className="text-xs opacity-90">{CENTER.address}</div>
                  <div className="text-xs opacity-90">{CENTER.phone} • {CENTER.email}</div>
                </div>
              </div>
              <div className="text-right text-xs">
                <div className="font-mono text-lg font-bold">{data.receipt_number}</div>
                <div className="opacity-90">Date: {shortDate(data.created_at)}</div>
                <div className="opacity-90">Printed: {dateTime(new Date())}</div>
              </div>
            </div>
          </div>

          <div className="p-8 space-y-6">
            <section>
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-2">Patient Information</div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
                <InfoRow label="Patient Name" value={data.patients?.patient_name} />
                <InfoRow label="Phone" value={data.patients?.phone} />
                <InfoRow label="Age" value={data.patients?.age?.toString()} />
                <InfoRow label="Gender" value={data.patients?.gender ?? ""} />
                <InfoRow label="Doctor" value={data.patients?.doctors?.doctor_name} />
                <InfoRow label="Address" value={data.patients?.address ?? ""} />
              </div>
            </section>

            <section>
              <table className="w-full text-sm border">
                <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
                  <tr>
                    <th className="text-left px-3 py-2 w-12">SL</th>
                    <th className="text-left px-3 py-2">Test Name</th>
                    <th className="text-right px-3 py-2 w-32">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {data.receipt_items.map((it, i) => (
                    <tr key={it.id} className="border-t">
                      <td className="px-3 py-2">{i + 1}</td><td className="px-3 py-2">{it.test_name}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{money(it.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="grid md:grid-cols-2 gap-6">
              <div>
                {data.payments.length > 0 && (
                  <>
                    <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-2 flex items-center gap-1"><HistoryIcon className="h-3 w-3" /> Payment History</div>
                    <ul className="border rounded divide-y text-sm">
                      {data.payments.map((p) => (
                        <li key={p.id} className="flex justify-between px-3 py-1.5">
                          <span className="text-slate-500 text-xs">{dateTime(p.payment_date)}</span>
                          <span className="font-semibold tabular-nums">{money(p.amount)}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
              <div className="ml-auto w-full max-w-xs space-y-1.5 text-sm">
                <SumRow label="Subtotal" value={money(data.subtotal)} />
                <SumRow label={`Discount (${data.discount_percentage}%)`} value={"- " + money(data.discount_amount)} />
                <div className="border-t mt-2 pt-2"><SumRow label="Grand Total" value={money(data.grand_total)} bold /></div>
                <SumRow label="Paid" value={money(data.paid_amount)} />
                <SumRow label="Due" value={money(data.due_amount)} bold />
                <div className="pt-2 flex justify-end"><StatusBadge status={status} /></div>
              </div>
            </section>

            <section className="grid grid-cols-2 gap-8 pt-16">
              <div className="border-t pt-2 text-center text-xs text-slate-600">Customer Signature</div>
              <div className="border-t pt-2 text-center text-xs text-slate-600">Authorized Signature</div>
            </section>

            <div className="text-[10px] text-slate-500 text-center border-t pt-3">
              Thank you for choosing {CENTER.name}. Please retain this receipt for future reference.
            </div>
          </div>
        </div>
      </div>

      <ReceivePaymentDialog
        target={payOpen ? {
          id: data.id, receipt_number: data.receipt_number, grand_total: data.grand_total,
          paid_amount: data.paid_amount, due_amount: data.due_amount, payment_status: data.payment_status,
          created_at: data.created_at, patients: null as never,
        } : null}
        onClose={() => setPayOpen(false)}
        onDone={() => refetch()}
      />
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return <div className="flex gap-2"><span className="text-slate-500 min-w-[80px]">{label}:</span><span className="font-medium">{value || "—"}</span></div>;
}
function SumRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return <div className={"flex justify-between " + (bold ? "font-bold text-base" : "")}><span>{label}</span><span className="tabular-nums">{value}</span></div>;
}
