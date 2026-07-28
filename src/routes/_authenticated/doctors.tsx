import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useState } from "react";
import { Loader2, Pencil, Trash2, Plus } from "lucide-react";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/doctors")({
  component: DoctorsPage,
  head: () => ({ meta: [{ title: "Doctors — MediBill" }] }),
});

interface Doctor { id: string; doctor_name: string; created_at: string }

function DoctorsPage() {
  const { data: session } = useSession();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Doctor | null>(null);
  const { data = [], isLoading } = useQuery({
    queryKey: ["doctors"],
    queryFn: async () => {
      const { data, error } = await supabase.from("doctors").select("id,doctor_name,created_at,patients(id,receipts(grand_total))").order("doctor_name");
      if (error) throw error;
      return data as (Doctor & { patients: { id: string; receipts: { grand_total: number }[] }[] })[];
    },
  });
  const update = useMutation({
    mutationFn: async (d: Doctor) => { const { error } = await supabase.from("doctors").update({ doctor_name: d.doctor_name }).eq("id", d.id); if (error) throw error; },
    onSuccess: () => { toast.success("Updated"); qc.invalidateQueries({ queryKey: ["doctors"] }); setEditing(null); },
    onError: (e) => toast.error((e as Error).message),
  });
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("doctors").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["doctors"] }); },
    onError: (e) => toast.error((e as Error).message),
  });

  if (session?.role !== "super_admin") return <div className="p-8 text-sm text-muted-foreground">Admins only.</div>;

  return (
    <div className="p-4 md:p-6 space-y-4">
      <Card>
        <CardHeader><CardTitle>Doctors</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Name</TableHead><TableHead>Patients</TableHead>
              <TableHead className="text-right">Total Billed</TableHead><TableHead></TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {isLoading && <TableRow><TableCell colSpan={4} className="text-center py-6"><Loader2 className="h-4 w-4 animate-spin inline" /></TableCell></TableRow>}
              {data.map((d) => {
                const total = d.patients.reduce((s, p) => s + p.receipts.reduce((ss, r) => ss + Number(r.grand_total), 0), 0);
                return (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.doctor_name}</TableCell>
                    <TableCell>{d.patients.length}</TableCell>
                    <TableCell className="text-right tabular-nums">৳{total.toLocaleString("en-IN")}</TableCell>
                    <TableCell className="text-right">
                      <Button size="icon" variant="ghost" onClick={() => setEditing(d)}><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => confirm(`Delete ${d.doctor_name}?`) && del.mutate(d.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit doctor</DialogTitle></DialogHeader>
          <div className="space-y-2"><Label>Name</Label><Input value={editing?.doctor_name ?? ""} onChange={(e) => setEditing((d) => d && { ...d, doctor_name: e.target.value })} /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button disabled={update.isPending} onClick={() => editing && update.mutate(editing)}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
