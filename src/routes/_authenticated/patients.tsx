import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Eye, Search, UserRound } from "lucide-react";
import { shortDate, money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/patients")({
  component: Patients,
  head: () => ({ meta: [{ title: "Patients — Kanti Diagnostic Centre" }] }),
});

interface PatientRow {
  id: string;
  patient_name: string;
  phone: string;
  age: number | null;
  gender: string | null;
  created_at: string;
  doctors: { doctor_name: string } | null;
  receipts: { id: string; grand_total: number; due_amount: number }[];
}

function Patients() {
  const [q, setQ] = useState("");
  const { data = [], isLoading } = useQuery({
    queryKey: ["patients"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select(
          "id,patient_name,phone,age,gender,created_at,doctors(doctor_name),receipts(id,grand_total,due_amount)",
        )
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data as unknown as PatientRow[];
    },
  });
  const s = q.trim().toLowerCase();
  const filtered = s
    ? data.filter((p) => p.patient_name.toLowerCase().includes(s) || p.phone.includes(s))
    : data;

  return (
    <div className="p-4 md:p-6 space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Patients</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            All registered patients and their records.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="bg-card rounded-2xl border border-border p-4 shadow-[var(--shadow-card)]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by patient name or phone number…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-card rounded-2xl border border-border shadow-[var(--shadow-card)] overflow-hidden">
        {/* Header */}
        <div className="hidden md:grid grid-cols-[1fr_auto_auto_auto_1fr_auto_auto_auto_auto] gap-0 bg-secondary/40 border-b border-border px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          <div>Name</div>
          <div className="px-3">Phone</div>
          <div className="px-3">Age</div>
          <div className="px-3">Gender</div>
          <div className="px-3">Doctor</div>
          <div className="px-3 text-center">Receipts</div>
          <div className="px-3 text-right">Total Billed</div>
          <div className="px-3 text-right">Due</div>
          <div className="px-3">Registered</div>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="p-8 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 skeleton rounded-xl" />
            ))}
          </div>
        )}

        {/* Empty */}
        {!isLoading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
            <div className="h-16 w-16 rounded-2xl bg-secondary flex items-center justify-center">
              <UserRound className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <div>
              <div className="font-semibold text-foreground">No patients found</div>
              <div className="text-sm text-muted-foreground mt-1">
                Try adjusting your search criteria.
              </div>
            </div>
          </div>
        )}

        {/* Rows */}
        {!isLoading && filtered.length > 0 && (
          <div className="divide-y divide-border/50">
            {filtered.map((p, idx) => {
              const total = p.receipts.reduce((s, r) => s + Number(r.grand_total), 0);
              const due = p.receipts.reduce((s, r) => s + Number(r.due_amount), 0);
              return (
                <div
                  key={p.id}
                  className={`group flex flex-col md:grid md:grid-cols-[1fr_auto_auto_auto_1fr_auto_auto_auto_auto] gap-1 md:gap-0 px-6 py-3.5 hover:bg-secondary/30 transition-colors duration-100 ${idx % 2 === 1 ? "bg-secondary/10" : ""}`}
                >
                  <div className="font-semibold text-sm text-foreground md:self-center">
                    {p.patient_name}
                  </div>
                  <div className="text-xs text-muted-foreground md:self-center md:px-3">
                    {p.phone}
                  </div>
                  <div className="text-xs text-muted-foreground md:self-center md:px-3">
                    {p.age ?? "—"}
                  </div>
                  <div className="text-xs text-muted-foreground md:self-center md:px-3">
                    {p.gender ?? "—"}
                  </div>
                  <div className="text-xs text-muted-foreground md:self-center md:px-3 truncate">
                    {p.doctors?.doctor_name ?? "—"}
                  </div>
                  <div className="text-center md:self-center md:px-3">
                    <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-primary text-xs font-bold">
                      {p.receipts.length}
                    </span>
                  </div>
                  <div className="text-right tabular-nums text-sm font-semibold md:self-center md:px-3">
                    {money(total)}
                  </div>
                  <div
                    className={`text-right tabular-nums text-sm font-semibold md:self-center md:px-3 ${due > 0 ? "text-red-500" : "text-muted-foreground"}`}
                  >
                    {money(due)}
                  </div>
                  <div className="flex items-center justify-between md:justify-center md:px-3">
                    <span className="text-xs text-muted-foreground">{shortDate(p.created_at)}</span>
                    {p.receipts[0] && (
                      <Button size="icon" variant="ghost" asChild className="h-8 w-8 md:ml-2">
                        <Link to="/receipts/$id" params={{ id: p.receipts[0].id }}>
                          <Eye className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer count */}
        {!isLoading && filtered.length > 0 && (
          <div className="border-t border-border px-6 py-3 text-xs text-muted-foreground bg-secondary/20">
            {filtered.length} patient{filtered.length !== 1 ? "s" : ""} {q ? "found" : "total"}
          </div>
        )}
      </div>
    </div>
  );
}
