import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Eye } from "lucide-react";
import { shortDate, money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/patients")({
  component: Patients,
  head: () => ({ meta: [{ title: "Patients — MediBill" }] }),
});

interface PatientRow {
  id: string; patient_name: string; phone: string; age: number | null; gender: string | null; created_at: string;
  doctors: { doctor_name: string } | null;
  receipts: { id: string; grand_total: number; due_amount: number }[];
}

function Patients() {
  const [q, setQ] = useState("");
  const { data = [], isLoading } = useQuery({
    queryKey: ["patients"],
    queryFn: async () => {
      const { data, error } = await supabase.from("patients")
        .select("id,patient_name,phone,age,gender,created_at,doctors(doctor_name),receipts(id,grand_total,due_amount)")
        .order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data as unknown as PatientRow[];
    },
  });
  const s = q.trim().toLowerCase();
  const filtered = s ? data.filter((p) => p.patient_name.toLowerCase().includes(s) || p.phone.includes(s)) : data;

  return (
    <div className="p-4 md:p-6 space-y-4">
      <Card>
        <CardHeader><CardTitle>Patients</CardTitle></CardHeader>
        <CardContent>
          <Input placeholder="Search by name or phone" value={q} onChange={(e) => setQ(e.target.value)} />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Name</TableHead><TableHead>Phone</TableHead><TableHead>Age</TableHead><TableHead>Gender</TableHead>
              <TableHead>Doctor</TableHead><TableHead>Receipts</TableHead>
              <TableHead className="text-right">Total Billed</TableHead><TableHead className="text-right">Due</TableHead>
              <TableHead>Registered</TableHead><TableHead></TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {isLoading && <TableRow><TableCell colSpan={10} className="text-center py-6"><Loader2 className="h-4 w-4 animate-spin inline" /></TableCell></TableRow>}
              {!isLoading && filtered.length === 0 && <TableRow><TableCell colSpan={10} className="text-center py-10 text-sm text-muted-foreground">No patients</TableCell></TableRow>}
              {filtered.map((p) => {
                const total = p.receipts.reduce((s, r) => s + Number(r.grand_total), 0);
                const due = p.receipts.reduce((s, r) => s + Number(r.due_amount), 0);
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.patient_name}</TableCell>
                    <TableCell>{p.phone}</TableCell>
                    <TableCell>{p.age ?? "—"}</TableCell>
                    <TableCell>{p.gender ?? "—"}</TableCell>
                    <TableCell className="text-xs">{p.doctors?.doctor_name ?? "—"}</TableCell>
                    <TableCell>{p.receipts.length}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(total)}</TableCell>
                    <TableCell className="text-right tabular-nums text-destructive">{money(due)}</TableCell>
                    <TableCell className="text-xs">{shortDate(p.created_at)}</TableCell>
                    <TableCell className="text-right">
                      {p.receipts[0] && <Button size="icon" variant="ghost" asChild><Link to="/receipts/$id" params={{ id: p.receipts[0].id }}><Eye className="h-4 w-4" /></Link></Button>}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
