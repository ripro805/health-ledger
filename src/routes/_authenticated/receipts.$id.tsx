import kdcLogoUrl from "@/assets/IMG_4028.PNG";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { db } from "@/lib/db";
import { useQuery } from "@tanstack/react-query";
import { money, shortDate, dateTime, CENTER } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import {
  Printer,
  FilePlus,
  ArrowLeft,
  DollarSign,
  History as HistoryIcon,
  Loader2,
  Download,
} from "lucide-react";
import { ReceivePaymentDialog } from "./receipts.index";
import { z } from "zod";

export const Route = createFileRoute("/_authenticated/receipts/$id")({
  component: ReceiptView,
  validateSearch: z.object({ print: z.coerce.number().optional() }),
  head: () => ({ meta: [{ title: "Receipt — Kanti Diagnostic Centre" }] }),
});

interface ReceiptDetail {
  id: string;
  receipt_number: string;
  created_at: string;
  subtotal: number;
  discount_percentage: number;
  discount_amount: number;
  grand_total: number;
  paid_amount: number;
  due_amount: number;
  payment_status: string;
  patients: {
    patient_name: string;
    phone: string;
    age: number | null;
    gender: string | null;
    address: string | null;
    doctors: { doctor_name: string } | null;
  } | null;
  receipt_items: { id: string; test_name: string; price: number }[];
  payments: { id: string; amount: number; payment_date: string }[];
}

function ReceiptView() {
  const { id } = Route.useParams();
  const { print } = Route.useSearch();
  const navigate = useNavigate();
  const [payOpen, setPayOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["receipt", id],
    queryFn: async () => {
      const { data, error } = await db
        .from("receipts")
        .select(
          "*, patients(patient_name,phone,age,gender,address,doctors(doctor_name)), receipt_items(id,test_name,price), payments(id,amount,payment_date)",
        )
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as unknown as ReceiptDetail;
    },
  });

  useEffect(() => {
    if (print && data) {
      setTimeout(() => {
        window.print();
        navigate({ to: "/new-receipt", replace: true });
      }, 400);
    }
  }, [print, data, navigate]);

  function handlePrint() {
    window.print();
    navigate({ to: "/new-receipt" });
  }

  async function handleDownload() {
    const element = document.querySelector(".print-area") as HTMLElement | null;
    if (!element) return;

    try {
      setDownloading(true);
      const html2pdf = (await import("html2pdf.js")).default;

      const opt = {
        margin: 10,
        filename: `receipt_${data?.receipt_number || "download"}.pdf`,
        image: { type: "jpeg" as const, quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          onclone: (doc: Document) => {
            const cvs = document.createElement("canvas");
            cvs.width = 1;
            cvs.height = 1;
            const ctx = cvs.getContext("2d", { willReadFrequently: true });
            if (!ctx) return;
            const ctx2d = ctx;
            function fix(c: string): string {
              if (!c || typeof c !== "string" || (!c.includes("oklch") && !c.includes("oklab")))
                return c;
              return c.replace(/okl(?:ch|ab)\([^)]+\)/g, (match) => {
                ctx2d.clearRect(0, 0, 1, 1);
                ctx2d.fillStyle = match;
                ctx2d.fillRect(0, 0, 1, 1);
                const d = ctx2d.getImageData(0, 0, 1, 1).data;
                return `rgba(${d[0]}, ${d[1]}, ${d[2]}, ${d[3] / 255})`;
              });
            }
            doc.querySelectorAll("*").forEach((el: Element) => {
              try {
                const htmlEl = el as HTMLElement;
                const st = window.getComputedStyle(htmlEl);
                for (let i = 0; i < st.length; i++) {
                  const prop = st[i];
                  const val = st.getPropertyValue(prop);
                  if (
                    val &&
                    typeof val === "string" &&
                    (val.includes("oklch") || val.includes("oklab"))
                  ) {
                    const priority = st.getPropertyPriority(prop);
                    htmlEl.style.setProperty(prop, fix(val), priority);
                  }
                }
              } catch (e) {
                // Ignore SVG or weird elements getComputedStyle errors
              }
            });
          },
        },
        jsPDF: { unit: "mm" as const, format: "a4", orientation: "portrait" as const },
        pagebreak: { mode: ["avoid-all", "css"] },

      };

      await html2pdf().set(opt).from(element).save();
      navigate({ to: "/new-receipt" });
    } catch (error: unknown) {
      console.error("PDF generation error:", error);
      const message = error instanceof Error ? error.message : "Unknown error";
      alert("Failed to generate PDF: " + message);
    } finally {
      setDownloading(false);
    }
  }

  if (isLoading || !data) {
    return (
      <div className="p-6 space-y-4">
        <div className="skeleton h-10 w-64 rounded-xl" />
        <div className="skeleton h-64 w-full rounded-2xl" />
        <div className="skeleton h-48 w-full rounded-2xl" />
      </div>
    );
  }

  const status = data.payment_status;
  const stampLabel =
    status === "paid" ? "PAID" : status === "partial" ? "PARTIALLY PAID" : "UNPAID";
  const stampColor =
    status === "paid"
      ? "text-emerald-600"
      : status === "partial"
        ? "text-amber-600"
        : "text-red-500";

  return (
    <div className="p-4 md:p-6 animate-fade-in">
      {/* Action Bar */}
      <div className="no-print flex flex-wrap items-center gap-2 mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate({ to: "/receipts" })}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back
        </Button>

        <div className="flex-1" />

        {data.due_amount > 0 && (
          <Button variant="outline" size="sm" onClick={() => setPayOpen(true)}>
            <DollarSign className="h-4 w-4 mr-1" />
            Receive Payment
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={handleDownload} disabled={downloading}>
          {downloading ? (
            <Loader2 className="h-4 w-4 mr-1 animate-spin" />
          ) : (
            <Download className="h-4 w-4 mr-1" />
          )}
          Download PDF
        </Button>
        <Button variant="outline" size="sm" onClick={handlePrint}>
          <Printer className="h-4 w-4 mr-1" />
          Print
        </Button>
        <Button asChild size="sm">
          <Link to="/new-receipt">
            <FilePlus className="h-4 w-4 mr-1" />
            New Receipt
          </Link>
        </Button>
      </div>

      {/* Receipt Document — 3 copies print in one click */}
      <div className="print-root space-y-6">
        {(["Patient Copy", "Lab Copy", "Office Copy"] as const).map((copyLabel, idx) => (
          <div key={copyLabel} className={idx === 0 ? "print-copy" : "print-copy print-only"}>
            <ReceiptDocument data={data} copyLabel={copyLabel} stampLabel={stampLabel} stampColor={stampColor} status={status} />
          </div>
        ))}
      </div>

      <ReceivePaymentDialog
        target={
          payOpen
            ? {
                id: data.id,
                receipt_number: data.receipt_number,
                grand_total: data.grand_total,
                paid_amount: data.paid_amount,
                due_amount: data.due_amount,
                payment_status: data.payment_status,
                created_at: data.created_at,
                patients: null as never,
              }
            : null
        }
        onClose={() => setPayOpen(false)}
        onDone={() => refetch()}
      />
    </div>
  );
}

function ReceiptDocument({
  data,
  copyLabel,
  stampLabel,
  stampColor,
  status,
}: {
  data: ReceiptDetail;
  copyLabel: string;
  stampLabel: string;
  stampColor: string;
  status: string;
}) {
  return (
      <div className="print-area mx-auto max-w-[560px] bg-white text-slate-900 shadow-xl rounded-2xl overflow-hidden border border-slate-200">
        <div className="relative">
          {/* Stamp */}
          <div className={`stamp ${stampColor}`}>{stampLabel}</div>

          {/* Premium Header */}
          <div
            className="p-8 text-white"
            style={{ background: "linear-gradient(135deg, #1E3A8A 0%, #1D4ED8 50%, #2563EB 100%)" }}
          >
            <div className="flex items-start justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="h-16 w-16 rounded-2xl bg-white grid place-items-center border border-white/20 flex-shrink-0 overflow-hidden">
                  <img src={kdcLogoUrl} alt="Kanti Diagnostic Centre logo" className="h-14 w-14 object-contain" />
                </div>
                <div>
                  <div className="text-2xl font-bold leading-tight tracking-tight">
                    {CENTER.name}
                  </div>
                  <div className="text-blue-100/90 text-sm mt-1">{CENTER.address}</div>
                  <div className="text-blue-100/80 text-xs mt-0.5">
                    {CENTER.phone} • {CENTER.email}
                  </div>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-xs font-semibold uppercase tracking-widest text-blue-200/80 mb-1">
                  Receipt
                </div>
                <div className="font-mono text-xl font-bold">{data.receipt_number}</div>
                <div className="text-blue-100/90 text-xs mt-2">
                  Date: {shortDate(data.created_at)}
                </div>
                <div className="text-blue-100/70 text-xs">Printed: {dateTime(new Date())}</div>
                <div className="mt-2 inline-block rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest">
                  {copyLabel}
                </div>
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="p-8 space-y-7">
            {/* Patient Info */}
            <section>
              <div className="flex items-center gap-2 mb-3">
                <div className="text-xs uppercase tracking-widest text-slate-400 font-bold">
                  Patient Information
                </div>
                <div className="flex-1 h-px bg-slate-100" />
              </div>
              <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
                <InfoRow label="Patient Name" value={data.patients?.patient_name} />
                <InfoRow label="Phone" value={data.patients?.phone} />
                <InfoRow label="Age" value={data.patients?.age?.toString()} />
                <InfoRow label="Gender" value={data.patients?.gender ?? ""} />
                <InfoRow label="Referred by" value={data.patients?.doctors?.doctor_name} />
                <InfoRow label="Address" value={data.patients?.address ?? ""} />
              </div>
            </section>

            {/* Tests Table */}
            <section>
              <div className="flex items-center gap-2 mb-3">
                <div className="text-xs uppercase tracking-widest text-slate-400 font-bold">
                  Tests & Services
                </div>
                <div className="flex-1 h-px bg-slate-100" />
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs uppercase">
                    <th className="text-left px-4 py-3 rounded-l-lg font-semibold tracking-wide w-12">
                      SL
                    </th>
                    <th className="text-left px-4 py-3 font-semibold tracking-wide">Test Name</th>
                    <th className="text-right px-4 py-3 rounded-r-lg font-semibold tracking-wide w-36">
                      Price
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.receipt_items.map((it, i) => (
                    <tr key={it.id} className={i % 2 === 1 ? "bg-slate-50/50" : ""}>
                      <td className="px-4 py-2.5 text-slate-400 font-medium text-xs">{i + 1}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-800">{it.test_name}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-slate-800">
                        {money(it.price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* Payment Summary Grid */}
            <section className="grid md:grid-cols-2 gap-8">
              {/* Payment History */}
              <div>
                {data.payments.length > 0 && (
                  <>
                    <div className="flex items-center gap-2 mb-3">
                      <HistoryIcon className="h-3 w-3 text-slate-400" />
                      <div className="text-xs uppercase tracking-widest text-slate-400 font-bold">
                        Payment History
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-100 overflow-hidden">
                      <ul className="divide-y divide-slate-100">
                        {data.payments.map((p) => (
                          <li key={p.id} className="flex justify-between px-4 py-2.5 text-xs">
                            <span className="text-slate-500">{dateTime(p.payment_date)}</span>
                            <span className="font-semibold tabular-nums text-emerald-600">
                              {money(p.amount)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </>
                )}
              </div>

              {/* Financial Summary */}
              <div className="space-y-2 text-sm">
                <SumRow label="Subtotal" value={money(data.subtotal)} />
                {data.discount_amount > 0 && (
                  <SumRow
                    label={`Discount (${data.discount_percentage}%)`}
                    value={`- ${money(data.discount_amount)}`}
                    muted
                  />
                )}
                <div className="border-t border-slate-100 pt-2">
                  <SumRow label="Grand Total" value={money(data.grand_total)} bold />
                </div>
                <SumRow label="Paid" value={money(data.paid_amount)} green />
                <SumRow label="Due" value={money(data.due_amount)} red />
                <div className="pt-2 flex justify-end">
                  <StatusBadge status={status} />
                </div>
              </div>
            </section>

            {/* Signature */}
            <section className="grid grid-cols-2 gap-10 pt-12">
              <div className="border-t border-slate-200 pt-3 text-center">
                <div className="text-xs text-slate-400 font-medium">Customer Signature</div>
              </div>
              <div className="border-t border-slate-200 pt-3 text-center">
                <div className="text-xs text-slate-400 font-medium">Authorized Signature</div>
              </div>
            </section>

            {/* Footer */}
            <div className="text-[11px] text-slate-400 text-center border-t border-slate-100 pt-4">
              Thank you for choosing {CENTER.name}. Please retain this receipt for future reference.
              <span className="ml-1 font-semibold text-slate-500">({copyLabel})</span>
            </div>
          </div>
        </div>
      </div>
  );
}


      <ReceivePaymentDialog
        target={
          payOpen
            ? {
                id: data.id,
                receipt_number: data.receipt_number,
                grand_total: data.grand_total,
                paid_amount: data.paid_amount,
                due_amount: data.due_amount,
                payment_status: data.payment_status,
                created_at: data.created_at,
                patients: null as never,
              }
            : null
        }
        onClose={() => setPayOpen(false)}
        onDone={() => refetch()}
      />
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex gap-2 text-sm">
      <span className="text-slate-400 min-w-[90px] font-medium">{label}:</span>
      <span className="font-semibold text-slate-800">{value || "—"}</span>
    </div>
  );
}

function SumRow({
  label,
  value,
  bold,
  muted,
  green,
  red,
}: {
  label: string;
  value: string;
  bold?: boolean;
  muted?: boolean;
  green?: boolean;
  red?: boolean;
}) {
  return (
    <div
      className={`flex justify-between ${bold ? "font-bold text-base text-slate-900" : "text-slate-600"}`}
    >
      <span>{label}</span>
      <span
        className={`tabular-nums ${green ? "text-emerald-600 font-semibold" : red ? "text-red-500 font-semibold" : muted ? "text-slate-400" : ""}`}
      >
        {value}
      </span>
    </div>
  );
}
