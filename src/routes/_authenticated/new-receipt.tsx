import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { toast } from "sonner";
import { X, Loader2, Plus, Check } from "lucide-react";
import { money } from "@/lib/format";
import { useQuery } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated/new-receipt")({
  component: NewReceipt,
  head: () => ({ meta: [{ title: "New Receipt — MediBill" }] }),
});

interface Test { id: string; test_name: string; price: number; allow_discount: boolean; status: string }
interface SelectedTest { key: string; test_id: string | null; test_name: string; price: number; allow_discount: boolean }

function NewReceipt() {
  const { data: session } = useSession();
  const navigate = useNavigate();

  const [patient, setPatient] = useState({ patient_name: "", phone: "", age: "", gender: "", address: "" });
  const [doctorName, setDoctorName] = useState("");
  const [doctorOpen, setDoctorOpen] = useState(false);
  const [selected, setSelected] = useState<SelectedTest[]>([]);
  const [testOpen, setTestOpen] = useState(false);
  const [discountPct, setDiscountPct] = useState("0");
  const [paidAmount, setPaidAmount] = useState("0");
  const [saving, setSaving] = useState(false);

  const { data: tests = [] } = useQuery({
    queryKey: ["tests-active"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tests").select("*").eq("status", "active").order("test_name");
      if (error) throw error;
      return data as Test[];
    },
  });
  const { data: doctors = [] } = useQuery({
    queryKey: ["doctors-all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("doctors").select("id,doctor_name").order("doctor_name");
      if (error) throw error;
      return data as { id: string; doctor_name: string }[];
    },
  });

  const doctorMatches = useMemo(() => {
    const q = doctorName.trim().toLowerCase();
    if (!q) return doctors.slice(0, 8);
    return doctors.filter((d) => d.doctor_name.toLowerCase().includes(q)).slice(0, 8);
  }, [doctorName, doctors]);

  const subtotal = selected.reduce((s, t) => s + Number(t.price || 0), 0);
  const discountableSubtotal = selected.filter((t) => t.allow_discount).reduce((s, t) => s + Number(t.price || 0), 0);
  const pct = Math.min(100, Math.max(0, parseFloat(discountPct) || 0));
  const discountAmount = +(discountableSubtotal * pct / 100).toFixed(2);
  const grandTotal = +(subtotal - discountAmount).toFixed(2);
  const paid = Math.min(grandTotal, Math.max(0, parseFloat(paidAmount) || 0));
  const due = +(grandTotal - paid).toFixed(2);
  const status: "paid" | "partial" | "unpaid" = paid <= 0 ? "unpaid" : due <= 0 ? "paid" : "partial";

  useEffect(() => {
    if (parseFloat(paidAmount) > grandTotal) setPaidAmount(String(grandTotal));
  }, [grandTotal, paidAmount]);

  function addTest(t: Test) {
    setSelected((s) => [...s, { key: crypto.randomUUID(), test_id: t.id, test_name: t.test_name, price: Number(t.price), allow_discount: t.allow_discount }]);
    setTestOpen(false);
  }
  function removeTest(k: string) { setSelected((s) => s.filter((x) => x.key !== k)); }

  function clearAll() {
    setPatient({ patient_name: "", phone: "", age: "", gender: "", address: "" });
    setDoctorName(""); setSelected([]); setDiscountPct("0"); setPaidAmount("0");
  }

  async function save() {
    if (!patient.patient_name.trim()) return toast.error("Patient name is required");
    if (!patient.phone.trim()) return toast.error("Phone is required");
    if (!doctorName.trim()) return toast.error("Doctor name is required");
    if (selected.length === 0) return toast.error("Select at least one test");

    setSaving(true);
    try {
      // Doctor upsert (case-insensitive via generated key)
      const nameKey = doctorName.trim().toLowerCase();
      const existing = doctors.find((d) => d.doctor_name.trim().toLowerCase() === nameKey);
      let doctorId = existing?.id ?? null;
      if (!doctorId) {
        const { data: doc, error } = await supabase.from("doctors").insert({ doctor_name: doctorName.trim() }).select("id").single();
        if (error) throw error;
        doctorId = doc.id;
      }

      const { data: pt, error: pErr } = await supabase.from("patients").insert({
        patient_name: patient.patient_name.trim(),
        phone: patient.phone.trim(),
        age: patient.age ? parseInt(patient.age) : null,
        gender: patient.gender || null,
        address: patient.address,
        doctor_id: doctorId,
      }).select("id").single();
      if (pErr) throw pErr;

      const { data: numRes, error: nErr } = await supabase.rpc("next_receipt_number");
      if (nErr) throw nErr;

      const { data: rec, error: rErr } = await supabase.from("receipts").insert({
        receipt_number: numRes as unknown as string,
        patient_id: pt.id,
        subtotal, discount_percentage: pct, discount_amount: discountAmount,
        grand_total: grandTotal, paid_amount: 0, due_amount: grandTotal, payment_status: "unpaid",
        created_by: session?.user?.id ?? null,
      }).select("id").single();
      if (rErr) throw rErr;

      const items = selected.map((t) => ({
        receipt_id: rec.id, test_id: t.test_id, test_name: t.test_name, price: t.price, allow_discount: t.allow_discount,
      }));
      const { error: iErr } = await supabase.from("receipt_items").insert(items);
      if (iErr) throw iErr;

      if (paid > 0) {
        const { error: payErr } = await supabase.from("payments").insert({ receipt_id: rec.id, amount: paid, received_by: session?.user?.id ?? null });
        if (payErr) throw payErr;
      }

      toast.success("Receipt saved");
      navigate({ to: "/receipts/$id", params: { id: rec.id } });
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setSaving(false); }
  }

  return (
    <div className="p-4 md:p-6 grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <Card>
          <CardHeader><CardTitle>Patient Information</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2"><Label>Patient Name *</Label><Input value={patient.patient_name} onChange={(e) => setPatient({ ...patient, patient_name: e.target.value })} /></div>
            <div className="space-y-2"><Label>Phone *</Label><Input value={patient.phone} onChange={(e) => setPatient({ ...patient, phone: e.target.value.replace(/[^0-9+\-\s]/g, "") })} /></div>
            <div className="space-y-2"><Label>Age</Label><Input type="number" min={0} value={patient.age} onChange={(e) => setPatient({ ...patient, age: e.target.value })} /></div>
            <div className="space-y-2">
              <Label>Gender</Label>
              <Select value={patient.gender} onValueChange={(v) => setPatient({ ...patient, gender: v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 md:col-span-2"><Label>Address</Label><Textarea rows={2} value={patient.address} onChange={(e) => setPatient({ ...patient, address: e.target.value })} /></div>
            <div className="space-y-2 md:col-span-2">
              <Label>Referring Doctor *</Label>
              <Popover open={doctorOpen} onOpenChange={setDoctorOpen}>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" role="combobox" className="w-full justify-between font-normal">
                    {doctorName || <span className="text-muted-foreground">Select a doctor…</span>}
                    <Plus className="h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="p-0 w-[--radix-popover-trigger-width]" align="start">
                  <Command>
                    <CommandInput placeholder="Search doctor…" />
                    <CommandList>
                      <CommandEmpty>
                        <div className="px-3 py-4 text-sm text-muted-foreground">
                          No doctor found. Ask an admin to add doctors from the Doctors page.
                        </div>
                      </CommandEmpty>
                      <CommandGroup>
                        {doctors.map((d) => (
                          <CommandItem key={d.id} value={d.doctor_name} onSelect={() => { setDoctorName(d.doctor_name); setDoctorOpen(false); }}>
                            <Check className={"mr-2 h-4 w-4 " + (doctorName === d.doctor_name ? "opacity-100" : "opacity-0")} />
                            {d.doctor_name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Tests</CardTitle>
            <Popover open={testOpen} onOpenChange={setTestOpen}>
              <PopoverTrigger asChild><Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Test</Button></PopoverTrigger>
              <PopoverContent className="p-0 w-[320px]" align="end">
                <Command>
                  <CommandInput placeholder="Search test…" />
                  <CommandList>
                    <CommandEmpty>No tests</CommandEmpty>
                    <CommandGroup>
                      {tests.map((t) => (
                        <CommandItem key={t.id} onSelect={() => addTest(t)}>
                          <Check className="mr-2 h-4 w-4 opacity-0" />
                          <span className="flex-1">{t.test_name}</span>
                          <span className="text-xs text-muted-foreground">{money(t.price)}</span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow>
                <TableHead className="w-10">#</TableHead><TableHead>Test</TableHead>
                <TableHead className="text-right">Price</TableHead><TableHead className="w-14"></TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {selected.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-8">No tests added</TableCell></TableRow>}
                {selected.map((t, i) => (
                  <TableRow key={t.key}>
                    <TableCell>{i + 1}</TableCell>
                    <TableCell>
                      {t.test_name}
                      {!t.allow_discount && <span className="ml-2 text-[10px] uppercase tracking-wide rounded bg-muted px-1.5 py-0.5">No discount</span>}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{money(t.price)}</TableCell>
                    <TableCell><Button size="icon" variant="ghost" onClick={() => removeTest(t.key)}><X className="h-4 w-4" /></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Summary</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Row label="Subtotal" value={money(subtotal)} />
            <div className="grid grid-cols-2 gap-2 items-center">
              <Label className="text-sm">Discount %</Label>
              <Input type="number" min={0} max={100} value={discountPct} onChange={(e) => setDiscountPct(e.target.value)} className="text-right" />
            </div>
            <Row label="Discount Amount" value={"- " + money(discountAmount)} muted />
            <div className="border-t pt-3"><Row label="Grand Total" value={money(grandTotal)} bold /></div>
            <div className="grid grid-cols-2 gap-2 items-center">
              <Label className="text-sm">Paid Amount</Label>
              <Input type="number" min={0} max={grandTotal} value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} className="text-right" />
            </div>
            <Row label="Due" value={money(due)} bold />
            <div className="flex items-center justify-between pt-2">
              <span className="text-sm">Status</span>
              <span className={
                "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide " +
                (status === "paid" ? "bg-success/15 text-success" : status === "partial" ? "bg-warning/20 text-warning-foreground" : "bg-destructive/15 text-destructive")
              }>{status === "partial" ? "Partially Paid" : status}</span>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-3 gap-2">
          <Button className="col-span-2" disabled={saving} onClick={save}>{saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Save Receipt</Button>
          <Button variant="outline" onClick={clearAll}>Clear</Button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, bold, muted }: { label: string; value: string; bold?: boolean; muted?: boolean }) {
  return (
    <div className={"flex justify-between " + (bold ? "text-base font-semibold" : "text-sm") + (muted ? " text-muted-foreground" : "")}>
      <span>{label}</span><span className="tabular-nums">{value}</span>
    </div>
  );
}
