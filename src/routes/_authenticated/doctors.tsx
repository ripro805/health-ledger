import { Link } from "@tanstack/react-router";
import { money, shortDate } from "@/lib/format";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useState } from "react";
import { Loader2, Pencil, Trash2, Plus } from "lucide-react";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/doctors")({
  component: DoctorsPage,
  head: () => ({ meta: [{ title: "Doctors — Kanti Diagnostic Centre" }] }),
});

interface Doctor {
  id: string;
  doctor_name: string;
  created_at: string;
}

function DoctorsPage() {
  const { data: session } = useSession();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [detail, setDetail] = useState<{ id: string; doctor_name: string } | null>(null);

  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const { data = [], isLoading } = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("doctors")
        .select("id,doctor_name,created_at,patients(id,receipts(grand_total))")
        .order("doctor_name");
      if (error) throw error;
      return data as (Doctor & {
        patients: { id: string; receipts: { grand_total: number }[] }[];
      })[];
    },
  });
  const create = useMutation({
    mutationFn: async (name: string) => {
      const { error } = await supabase.from("doctors").insert({ doctor_name: name });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Doctor added");
      qc.invalidateQueries({ queryKey: ["doctors"] });
      qc.invalidateQueries({ queryKey: ["doctors-all"] });
      setAdding(false);
      setNewName("");
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const update = useMutation({
    mutationFn: async (d: Doctor) => {
      const { error } = await supabase
        .from("doctors")
        .update({ doctor_name: d.doctor_name })
        .eq("id", d.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Updated");
      qc.invalidateQueries({ queryKey: ["doctors"] });
      qc.invalidateQueries({ queryKey: ["doctors-all"] });
      setEditing(null);
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("doctors").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["doctors"] });
      qc.invalidateQueries({ queryKey: ["doctors-all"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  if (session?.role !== "super_admin")
    return <div className="p-8 text-sm text-muted-foreground">Admins only.</div>;

  return (
    <div className="p-4 md:p-6 space-y-4">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Doctors</CardTitle>
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Add Doctor
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Patients</TableHead>
                <TableHead className="text-right">Total Billed</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-6">
                    <Loader2 className="h-4 w-4 animate-spin inline" />
                  </TableCell>
                </TableRow>
              )}
              {data.map((d) => {
                const total = d.patients.reduce(
                  (s, p) => s + p.receipts.reduce((ss, r) => ss + Number(r.grand_total), 0),
                  0,
                );
                return (
                  <TableRow
                    key={d.id}
                    className="cursor-pointer"
                    onClick={() => setDetail({ id: d.id, doctor_name: d.doctor_name })}
                  >
                    <TableCell className="font-medium">{d.doctor_name}</TableCell>
                    <TableCell>{d.patients.length}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      ৳{total.toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <Button size="icon" variant="ghost" onClick={() => setEditing(d)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => confirm(`Delete ${d.doctor_name}?`) && del.mutate(d.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}

            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog
        open={adding}
        onOpenChange={(o) => {
          if (!o) {
            setAdding(false);
            setNewName("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add doctor</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Name</Label>
            <Input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Dr. Full Name"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setAdding(false);
                setNewName("");
              }}
            >
              Cancel
            </Button>
            <Button
              disabled={create.isPending || !newName.trim()}
              onClick={() => create.mutate(newName.trim())}
            >
              Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit doctor</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Name</Label>
            <Input
              value={editing?.doctor_name ?? ""}
              onChange={(e) => setEditing((d) => d && { ...d, doctor_name: e.target.value })}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button disabled={update.isPending} onClick={() => editing && update.mutate(editing)}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DoctorDetailDialog doctor={detail} onClose={() => setDetail(null)} />
    </div>

  );
}

interface DoctorPatient {
  id: string;
  patient_name: string;
  phone: string;
  age: number | null;
  gender: string | null;
  created_at: string;
  receipts: { id: string; receipt_number: string; grand_total: number; due_amount: number; created_at: string }[];
}

function DoctorDetailDialog({
  doctor,
  onClose,
}: {
  doctor: { id: string; doctor_name: string } | null;
  onClose: () => void;
}) {
  const { data = [], isLoading } = useQuery({
    queryKey: ["doctor-detail", doctor?.id],
    enabled: !!doctor,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select(
          "id,patient_name,phone,age,gender,created_at,receipts(id,receipt_number,grand_total,due_amount,created_at)",
        )
        .eq("doctor_id", doctor!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as DoctorPatient[];
    },
  });

  const receipts = data.flatMap((p) => p.receipts);
  const billed = receipts.reduce((s, r) => s + Number(r.grand_total), 0);
  const due = receipts.reduce((s, r) => s + Number(r.due_amount), 0);

  return (
    <Dialog open={!!doctor} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{doctor?.doctor_name}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Patients referred", value: String(data.length) },
            { label: "Receipts", value: String(receipts.length) },
            { label: "Total billed", value: money(billed) },
            { label: "Outstanding due", value: money(due) },
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-secondary p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                {s.label}
              </div>
              <div className="font-bold tabular-nums">{s.value}</div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-border overflow-hidden max-h-[50vh] overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Age / Gender</TableHead>
                <TableHead>Receipts</TableHead>
                <TableHead className="text-right">Billed</TableHead>
                <TableHead className="text-right">Due</TableHead>
                <TableHead>Registered</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-6">
                    <Loader2 className="h-4 w-4 animate-spin inline" />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-6 text-sm text-muted-foreground">
                    No patients referred yet.
                  </TableCell>
                </TableRow>
              )}
              {data.map((p) => {
                const b = p.receipts.reduce((s, r) => s + Number(r.grand_total), 0);
                const d = p.receipts.reduce((s, r) => s + Number(r.due_amount), 0);
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.patient_name}</TableCell>
                    <TableCell className="text-xs">{p.phone}</TableCell>
                    <TableCell className="text-xs">
                      {p.age ?? "—"} / {p.gender ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs">
                      {p.receipts.map((r) => (
                        <Link
                          key={r.id}
                          to="/receipts/$id"
                          params={{ id: r.id }}
                          className="text-primary hover:underline block font-mono"
                        >
                          {r.receipt_number}
                        </Link>
                      ))}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{money(b)}</TableCell>
                    <TableCell
                      className={`text-right tabular-nums ${d > 0 ? "text-red-500" : "text-muted-foreground"}`}
                    >
                      {money(d)}
                    </TableCell>
                    <TableCell className="text-xs">{shortDate(p.created_at)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
