import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { db } from "@/lib/db";
import { useSession } from "@/lib/session";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  X,
  Loader2,
  Check,
  User,
  Phone,
  Calendar,
  MapPin,
  Stethoscope,
  FlaskConical,
  ReceiptText,
  Percent,
  Wallet,
  ArrowRight,
  Search,
} from "lucide-react";
import { money, stripDr, withDrPrefix } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated/new-receipt")({
  component: NewReceipt,
  head: () => ({ meta: [{ title: "New Receipt — Kanti Diagnostic Centre" }] }),
});

interface Test {
  id: string;
  test_name: string;
  price: number;
  allow_discount: boolean;
  status: string;
}
interface SelectedTest {
  key: string;
  test_id: string | null;
  test_name: string;
  price: number;
  allow_discount: boolean;
}

function NewReceipt() {
  const { data: session } = useSession();
  const navigate = useNavigate();

  const [patient, setPatient] = useState({
    patient_name: "",
    phone: "",
    age: "",
    gender: "",
    address: "",
  });
  const [doctorName, setDoctorName] = useState("");
  const [doctorOpen, setDoctorOpen] = useState(false);
  const [selected, setSelected] = useState<SelectedTest[]>([]);
  const [testSearch, setTestSearch] = useState("");
  const [discountPct, setDiscountPct] = useState("0");
  const [paidAmount, setPaidAmount] = useState("0");
  const [saving, setSaving] = useState(false);

  const { data: tests = [] } = useQuery({
    queryKey: ["tests-active"],
    queryFn: async () => {
      const { data, error } = await db
        .from("tests")
        .select("*")
        .eq("status", "active")
        .order("test_name");
      if (error) throw error;
      return data as Test[];
    },
  });
  const { data: doctors = [] } = useQuery({
    queryKey: ["doctors-all"],
    queryFn: async () => {
      const { data, error } = await db
        .from("doctors")
        .select("id,doctor_name")
        .order("doctor_name");
      if (error) throw error;
      return data as { id: string; doctor_name: string }[];
    },
  });

  const subtotal = selected.reduce((s, t) => s + Number(t.price || 0), 0);
  const discountableSubtotal = selected
    .filter((t) => t.allow_discount)
    .reduce((s, t) => s + Number(t.price || 0), 0);
  const pct = Math.min(100, Math.max(0, parseFloat(discountPct) || 0));
  const discountAmount = +((discountableSubtotal * pct) / 100).toFixed(2);
  const grandTotal = +(subtotal - discountAmount).toFixed(2);
  const paid = Math.min(grandTotal, Math.max(0, parseFloat(paidAmount) || 0));
  const due = +(grandTotal - paid).toFixed(2);
  const status: "paid" | "partial" | "unpaid" =
    paid <= 0 ? "unpaid" : due <= 0 ? "paid" : "partial";

  useEffect(() => {
    if (parseFloat(paidAmount) > grandTotal) setPaidAmount(String(grandTotal));
  }, [grandTotal, paidAmount]);

  function toggleTest(t: Test) {
    setSelected((s) => {
      const exists = s.find((x) => x.test_id === t.id);
      if (exists) return s.filter((x) => x.key !== exists.key);
      return [
        ...s,
        {
          key: crypto.randomUUID(),
          test_id: t.id,
          test_name: t.test_name,
          price: Number(t.price),
          allow_discount: t.allow_discount,
        },
      ];
    });
  }
  function removeTest(k: string) {
    setSelected((s) => s.filter((x) => x.key !== k));
  }

  const filteredTests = tests.filter((t) =>
    t.test_name.toLowerCase().includes(testSearch.trim().toLowerCase()),
  );

  function clearAll() {
    setPatient({ patient_name: "", phone: "", age: "", gender: "", address: "" });
    setDoctorName("");
    setSelected([]);
    setDiscountPct("0");
    setPaidAmount("0");
  }

  async function save() {
    if (!patient.patient_name.trim()) return toast.error("Patient name is required");
    if (!patient.phone.trim()) return toast.error("Phone is required");
    if (!doctorName.trim()) return toast.error("Please enter a doctor name");
    if (selected.length === 0) return toast.error("Select at least one test");

    setSaving(true);
    try {
      const trimmed = withDrPrefix(doctorName.trim());
      const existing = doctors.find(
        (d) => d.doctor_name.toLowerCase().trim() === trimmed.toLowerCase().trim(),
      );

      let doctorId: string;
      if (existing) {
        doctorId = existing.id;
      } else {
        // Try insert with ON CONFLICT on the generated doctor_name_key column.
        // Use maybeSingle so DO NOTHING paths don't throw.
        const { data: newDoc, error: dErr } = await db
          .from("doctors")
          .upsert(
            { doctor_name: trimmed },
            { onConflict: "doctor_name_key", ignoreDuplicates: false },
          )
          .select("id")
          .maybeSingle();
        if (dErr) {
          // duplicate or other error — try to find existing doctor (may not exist due to race)
          // Try lookup by generated key first; if the production DB hasn't run
          // the migration that creates `doctor_name_key`, that query may fail.
          // In that case fall back to a case-insensitive match on `doctor_name`.
          let found: any = null;
          let fErr: Error | null = null;
          try {
            const res = await db
              .from("doctors")
              .select("id")
              .eq("doctor_name_key", trimmed.toLowerCase())
              .maybeSingle();
            found = res.data;
            fErr = res.error;
          } catch (e) {
            fErr = e as Error;
          }

          if (fErr || !found) {
            // Try a case-insensitive name search as a fallback.
            const res2 = await db
              .from("doctors")
              .select("id")
              .ilike("doctor_name", trimmed)
              .maybeSingle();
            if (res2.error) throw res2.error;
            if (!res2.data) throw new Error("Could not find or create doctor");
            doctorId = (res2.data as any).id;
          } else {
            doctorId = (found as any).id;
          }
        } else {
          doctorId = newDoc.id;
        }
      }

      const { data: pt, error: pErr } = await db
        .from("patients")
        .insert({
          patient_name: patient.patient_name.trim(),
          phone: patient.phone.trim(),
          age: patient.age ? parseInt(patient.age) : null,
          gender: patient.gender || null,
          address: patient.address,
          doctor_id: doctorId,
        })
        .select("id")
        .single();
      if (pErr) throw pErr;

      const { data: numRes, error: nErr } = await db.rpc("next_receipt_number");
      if (nErr) throw nErr;

      const { data: rec, error: rErr } = await db
        .from("receipts")
        .insert({
          receipt_number: numRes as unknown as string,
          patient_id: pt.id,
          subtotal,
          discount_percentage: pct,
          discount_amount: discountAmount,
          grand_total: grandTotal,
          paid_amount: 0,
          due_amount: grandTotal,
          payment_status: "unpaid",
          created_by: null,
        })
        .select("id")
        .single();
      if (rErr) throw rErr;

      const items = selected.map((t) => ({
        receipt_id: rec.id,
        test_id: t.test_id,
        test_name: t.test_name,
        price: t.price,
        allow_discount: t.allow_discount,
      }));
      const { error: iErr } = await db.from("receipt_items").insert(items);
      if (iErr) throw iErr;

      if (paid > 0) {
        const { error: payErr } = await db
          .from("payments")
          .insert({ receipt_id: rec.id, amount: paid, received_by: null });
        if (payErr) throw payErr;
      }

      toast.success("Receipt saved successfully");
      navigate({ to: "/receipts/$id", params: { id: rec.id } });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const statusColor = {
    paid: "bg-emerald-100 text-emerald-700 border-emerald-200",
    partial: "bg-amber-100 text-amber-700 border-amber-200",
    unpaid: "bg-red-100 text-red-700 border-red-200",
  }[status];

  return (
    <div className="p-4 md:p-6 animate-fade-in">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">New Receipt</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Fill in patient information and tests to generate a receipt.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* LEFT — Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Patient Information */}
          <section className="bg-card rounded-2xl border border-border shadow-[var(--shadow-card)] overflow-hidden">
            <div className="flex items-center gap-3 p-5 border-b border-border bg-secondary/30">
              <div className="h-9 w-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <User
                  className="h-4.5 w-4.5 text-blue-600"
                  style={{ width: "18px", height: "18px" }}
                />
              </div>
              <div>
                <div className="font-semibold text-foreground text-sm">Patient Information</div>
                <div className="text-xs text-muted-foreground">Personal details and contact</div>
              </div>
            </div>
            <div className="p-5 grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Patient Name *
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={patient.patient_name}
                    onChange={(e) => setPatient({ ...patient, patient_name: e.target.value })}
                    placeholder="Full name"
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Phone *
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={patient.phone}
                    onChange={(e) =>
                      setPatient({ ...patient, phone: e.target.value.replace(/[^0-9+\-\s]/g, "") })
                    }
                    placeholder="+880 1700 000000"
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Age
                </Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="number"
                    min={0}
                    value={patient.age}
                    onChange={(e) => setPatient({ ...patient, age: e.target.value })}
                    placeholder="e.g. 35"
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Gender
                </Label>
                <Select
                  value={patient.gender}
                  onValueChange={(v) => setPatient({ ...patient, gender: v })}
                >
                  <SelectTrigger className="rounded-xl border-input h-10">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Address
                </Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Textarea
                    rows={2}
                    value={patient.address}
                    onChange={(e) => setPatient({ ...patient, address: e.target.value })}
                    placeholder="Street, City"
                    className="pl-10 rounded-xl border-input resize-none"
                  />
                </div>
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Referring Doctor *
                </Label>
                <div className="relative">
                  <Stethoscope className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
                  <span className="absolute left-9 top-1/2 -translate-y-1/2 text-sm font-semibold text-foreground z-10">
                    Dr.
                  </span>
                  <Input
                    value={doctorName}
                    onChange={(e) => {
                      setDoctorName(e.target.value);
                      setDoctorOpen(true);
                    }}
                    onFocus={() => setDoctorOpen(true)}
                    onBlur={() => setTimeout(() => setDoctorOpen(false), 150)}
                    placeholder="Karim Hasan (type to search or add new)"
                    autoComplete="off"
                    className="pl-[4.25rem]"
                  />
                  {doctorOpen &&
                    (() => {
                      const q = stripDr(doctorName).toLowerCase().trim();
                      const scored = doctors
                        .map((d) => {
                          const name = stripDr(d.doctor_name).toLowerCase();
                          if (!q) return { d, rank: 2 };
                          if (name.startsWith(q)) return { d, rank: 0 };
                          if (name.includes(q)) return { d, rank: 1 };
                          // match any word start (e.g. "ha" -> "Karim Hasan")
                          if (name.split(/\s+/).some((w) => w.startsWith(q)))
                            return { d, rank: 1 };
                          return null;
                        })
                        .filter(Boolean) as { d: (typeof doctors)[number]; rank: number }[];
                      const matches = scored
                        .sort(
                          (a, b) =>
                            a.rank - b.rank ||
                            stripDr(a.d.doctor_name).localeCompare(stripDr(b.d.doctor_name)),
                        )
                        .slice(0, 8)
                        .map((m) => m.d);
                      if (matches.length === 0) return null;
                      return (
                        <div className="absolute z-50 mt-1 w-full max-h-64 overflow-y-auto rounded-xl border border-border bg-card shadow-lg">
                          {matches.map((d) => (
                            <button
                              type="button"
                              key={d.id}
                              className="w-full text-left px-4 py-2.5 text-sm hover:bg-secondary flex items-center gap-2 transition-colors"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setDoctorName(stripDr(d.doctor_name));
                                setDoctorOpen(false);
                              }}
                            >
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                              {withDrPrefix(d.doctor_name)}
                            </button>
                          ))}
                        </div>
                      );
                    })()}

                </div>

              </div>
            </div>
          </section>

          {/* Tests Section */}
          <section className="bg-card rounded-2xl border border-border shadow-[var(--shadow-card)] overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-border bg-secondary/30">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-emerald-50 flex items-center justify-center">
                  <FlaskConical
                    className="h-4.5 w-4.5 text-emerald-600"
                    style={{ width: "18px", height: "18px" }}
                  />
                </div>
                <div>
                  <div className="font-semibold text-foreground text-sm">Tests & Services</div>
                  <div className="text-xs text-muted-foreground">
                    {selected.length} test{selected.length !== 1 ? "s" : ""} selected
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search tests…"
                  value={testSearch}
                  onChange={(e) => setTestSearch(e.target.value)}
                  className="pl-10 rounded-xl border-input"
                />
              </div>

              {/* Checkbox list */}
              <div className="rounded-xl border border-border overflow-hidden">
                {filteredTests.length === 0 ? (
                  <div className="py-10 text-center text-sm text-muted-foreground">
                    No tests found
                  </div>
                ) : (
                  <div className="max-h-[260px] overflow-y-auto divide-y divide-border/50">
                    {filteredTests.map((t) => {
                      const isSelected = selected.some((s) => s.test_id === t.id);
                      return (
                        <label
                          key={t.id}
                          className={cn(
                            "flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors",
                            isSelected ? "bg-emerald-50/40" : "hover:bg-secondary/30",
                          )}
                        >
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleTest(t)}
                            className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                          />
                          <span className="flex-1 text-sm font-medium text-foreground">
                            {t.test_name}
                          </span>
                          {!t.allow_discount && (
                            <span className="text-[10px] uppercase tracking-wide bg-amber-50 text-amber-600 border border-amber-200 rounded-full px-2 py-0.5 font-semibold">
                              No discount
                            </span>
                          )}
                          <span className="text-xs font-semibold text-primary tabular-nums">
                            {money(t.price)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Selected summary */}
              {selected.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 gap-2 text-center rounded-xl bg-secondary/20">
                  <div className="h-12 w-12 rounded-2xl bg-secondary flex items-center justify-center mb-1">
                    <FlaskConical className="h-6 w-6 text-muted-foreground/30" />
                  </div>
                  <div className="text-sm font-semibold text-foreground">No tests selected</div>
                  <div className="text-xs text-muted-foreground">
                    Tick the checkboxes above to add tests to this receipt.
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-border overflow-hidden">
                  <div className="grid grid-cols-[2rem_1fr_8rem_2.5rem] gap-3 px-4 py-2 bg-secondary/30 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    <div>#</div>
                    <div>Selected Test</div>
                    <div className="text-right">Price</div>
                    <div />
                  </div>
                  <div className="divide-y divide-border/50">
                    {selected.map((t, i) => (
                      <div
                        key={t.key}
                        className="grid grid-cols-[2rem_1fr_8rem_2.5rem] gap-3 items-center px-4 py-2.5 hover:bg-secondary/20 transition-colors group"
                      >
                        <div className="text-sm text-muted-foreground font-medium">{i + 1}</div>
                        <div className="text-sm font-medium text-foreground">{t.test_name}</div>
                        <div className="text-right text-sm font-semibold tabular-nums text-foreground">
                          {money(t.price)}
                        </div>
                        <button
                          onClick={() => removeTest(t.key)}
                          className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-red-50 transition-all duration-150 opacity-0 group-hover:opacity-100"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between px-4 py-2.5 bg-secondary/20">
                    <span className="text-xs font-semibold uppercase text-muted-foreground tracking-wide">
                      {selected.length} test{selected.length !== 1 ? "s" : ""}
                    </span>
                    <span className="font-bold text-foreground tabular-nums">{money(subtotal)}</span>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT — Summary & Save */}
        <div className="space-y-5">
          {/* Payment Summary */}
          <section className="bg-card rounded-2xl border border-border shadow-[var(--shadow-card)] overflow-hidden sticky top-20">
            <div className="flex items-center gap-3 p-5 border-b border-border bg-secondary/30">
              <div className="h-9 w-9 rounded-xl bg-violet-50 flex items-center justify-center">
                <ReceiptText
                  className="h-4.5 w-4.5 text-violet-600"
                  style={{ width: "18px", height: "18px" }}
                />
              </div>
              <div>
                <div className="font-semibold text-foreground text-sm">Payment Summary</div>
                <div className="text-xs text-muted-foreground">Live calculation</div>
              </div>
            </div>
            <div className="p-5 space-y-4">
              {/* Subtotal */}
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-semibold tabular-nums">{money(subtotal)}</span>
              </div>

              {/* Discount Input */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Discount %
                </Label>
                <div className="relative">
                  <Percent className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={discountPct}
                    onChange={(e) => setDiscountPct(e.target.value)}
                    className="pl-10 text-right"
                  />
                </div>
              </div>

              {discountAmount > 0 && (
                <div className="flex items-center justify-between text-sm text-emerald-600">
                  <span>Discount</span>
                  <span className="font-semibold tabular-nums">- {money(discountAmount)}</span>
                </div>
              )}

              {/* Grand Total */}
              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="font-bold text-foreground">Grand Total</span>
                <span className="text-lg font-bold tabular-nums text-foreground">
                  {money(grandTotal)}
                </span>
              </div>

              {/* Paid Amount Input */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Amount Paid
                </Label>
                <div className="relative">
                  <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="number"
                    min={0}
                    max={grandTotal}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    className="pl-10 text-right"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Due Amount</span>
                <span
                  className={`font-bold tabular-nums ${due > 0 ? "text-red-500" : "text-emerald-600"}`}
                >
                  {money(due)}
                </span>
              </div>

              {/* Status Badge */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-muted-foreground font-medium">Payment Status</span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${statusColor}`}
                >
                  {status === "partial" ? "Partially Paid" : status}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="p-5 pt-0 space-y-2.5">
              <Button className="w-full h-11 text-sm" disabled={saving} onClick={save}>
                {saving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4 mr-2" />
                )}
                Save Receipt
              </Button>
              <Button variant="outline" className="w-full" onClick={clearAll}>
                Clear All
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
