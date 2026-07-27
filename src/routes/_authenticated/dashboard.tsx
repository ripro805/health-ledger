import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { money } from "@/lib/format";
import { Users, ReceiptText, Wallet, AlertCircle, TrendingUp, Activity, FilePlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend,
} from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Dashboard — MediBill" }] }),
});

interface Receipt { id: string; grand_total: number; paid_amount: number; due_amount: number; payment_status: string; created_at: string; receipt_items?: { test_name: string }[] }

function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const [{ data: receipts }, { count: patients }, { count: doctors }, { count: tests }] = await Promise.all([
        supabase.from("receipts").select("id,grand_total,paid_amount,due_amount,payment_status,created_at,receipt_items(test_name)").order("created_at", { ascending: false }).limit(500),
        supabase.from("patients").select("id", { count: "exact", head: true }),
        supabase.from("doctors").select("id", { count: "exact", head: true }),
        supabase.from("tests").select("id", { count: "exact", head: true }),
      ]);
      return { receipts: (receipts ?? []) as Receipt[], patients: patients ?? 0, doctors: doctors ?? 0, tests: tests ?? 0 };
    },
  });

  if (isLoading || !data) return <div className="p-10 text-center"><Loader2 className="h-6 w-6 animate-spin inline text-primary" /></div>;

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const monthAgo = new Date(today); monthAgo.setDate(monthAgo.getDate() - 29);

  const todays = data.receipts.filter((r) => new Date(r.created_at) >= today);
  const monthly = data.receipts.filter((r) => new Date(r.created_at) >= monthAgo);
  const totalIncome = data.receipts.reduce((s, r) => s + Number(r.paid_amount), 0);
  const todayIncome = todays.reduce((s, r) => s + Number(r.paid_amount), 0);
  const monthlyIncome = monthly.reduce((s, r) => s + Number(r.paid_amount), 0);
  const pendingDue = data.receipts.reduce((s, r) => s + Number(r.due_amount), 0);
  const paidCount = data.receipts.filter((r) => r.payment_status === "paid").length;
  const partialCount = data.receipts.filter((r) => r.payment_status === "partial").length;
  const unpaidCount = data.receipts.filter((r) => r.payment_status === "unpaid").length;

  // Daily income for last 14 days
  const dayMap = new Map<string, { day: string; income: number; patients: number }>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dayMap.set(key, { day: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }), income: 0, patients: 0 });
  }
  data.receipts.forEach((r) => {
    const key = r.created_at.slice(0, 10);
    const e = dayMap.get(key); if (e) { e.income += Number(r.paid_amount); e.patients += 1; }
  });
  const daily = Array.from(dayMap.values());

  const testCounts = new Map<string, number>();
  data.receipts.forEach((r) => r.receipt_items?.forEach((i) => testCounts.set(i.test_name, (testCounts.get(i.test_name) ?? 0) + 1)));
  const topTests = [...testCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, count]) => ({ name, count }));

  const statusPie = [
    { name: "Paid", value: paidCount, color: "oklch(0.65 0.17 150)" },
    { name: "Partial", value: partialCount, color: "oklch(0.75 0.16 60)" },
    { name: "Unpaid", value: unpaidCount, color: "oklch(0.6 0.22 25)" },
  ];

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Live overview of your diagnostic center.</p>
        </div>
        <Button asChild><Link to="/new-receipt"><FilePlus className="h-4 w-4 mr-1" /> New Receipt</Link></Button>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Stat icon={Users} label="Total Patients" value={data.patients.toString()} accent="primary" />
        <Stat icon={ReceiptText} label="Today's Receipts" value={todays.length.toString()} sub={`${data.receipts.length} total`} accent="primary" />
        <Stat icon={Wallet} label="Today's Income" value={money(todayIncome)} sub={`Monthly ${money(monthlyIncome)}`} accent="success" />
        <Stat icon={AlertCircle} label="Pending Due" value={money(pendingDue)} sub={`${unpaidCount + partialCount} open`} accent="destructive" />
        <Stat icon={TrendingUp} label="Total Income" value={money(totalIncome)} accent="success" />
        <Stat icon={Activity} label="Paid Receipts" value={paidCount.toString()} accent="success" />
        <Stat icon={Activity} label="Partially Paid" value={partialCount.toString()} accent="warning" />
        <Stat icon={Activity} label="Unpaid" value={unpaidCount.toString()} accent="destructive" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Daily income</CardTitle><CardDescription>Last 14 days</CardDescription></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => money(v)} />
                <Bar dataKey="income" fill="oklch(0.5 0.18 250)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Payment status</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusPie} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2}>
                  {statusPie.map((s, i) => <Cell key={i} fill={s.color} />)}
                </Pie>
                <Tooltip /><Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Most popular tests</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topTests} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="oklch(0.7 0.16 155)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Daily patient count</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="patients" fill="oklch(0.6 0.15 220)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, accent }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; sub?: string; accent: "primary" | "success" | "warning" | "destructive" }) {
  const bg = { primary: "bg-primary/10 text-primary", success: "bg-success/15 text-success", warning: "bg-warning/20 text-warning-foreground", destructive: "bg-destructive/15 text-destructive" }[accent];
  return (
    <Card>
      <CardContent className="p-4 flex items-start gap-3">
        <div className={"h-10 w-10 rounded-lg grid place-items-center " + bg}><Icon className="h-5 w-5" /></div>
        <div className="min-w-0">
          <div className="text-xs uppercase text-muted-foreground font-medium tracking-wide">{label}</div>
          <div className="text-xl font-bold truncate tabular-nums">{value}</div>
          {sub && <div className="text-[11px] text-muted-foreground truncate">{sub}</div>}
        </div>
      </CardContent>
    </Card>
  );
}
