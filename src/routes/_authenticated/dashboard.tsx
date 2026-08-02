import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  PeriodFilter,
  periodMatcher,
  periodLabel,
  DEFAULT_PERIOD,
  type PeriodValue,
} from "@/components/period-filter";
import { money } from "@/lib/format";
import {
  Users,
  ReceiptText,
  Wallet,
  AlertCircle,
  TrendingUp,
  Activity,
  FilePlus,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
  Area,
  AreaChart,
} from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Dashboard — Kanti Diagnostic Centre" }] }),
});

interface Receipt {
  id: string;
  grand_total: number;
  paid_amount: number;
  due_amount: number;
  payment_status: string;
  created_at: string;
  receipt_items?: { test_name: string }[];
}

const STATUS_COLORS = {
  Paid: "#10B981",
  Partial: "#F59E0B",
  Unpaid: "#EF4444",
};

interface ChartTooltipPayload {
  dataKey?: string | number;
  name?: string;
  value?: number;
  color?: string;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: ChartTooltipPayload[];
  label?: string;
}) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-border rounded-xl px-4 py-3 shadow-lg text-sm">
        <div className="font-semibold text-foreground mb-1">{label}</div>
        {payload.map((p) => (
          <div key={p.dataKey} className="flex items-center gap-2 text-muted-foreground">
            <span className="h-2 w-2 rounded-full inline-block" style={{ background: p.color }} />
            <span>{p.name}:</span>
            <span className="font-semibold text-foreground">
              {p.name === "income" ? money(p.value) : p.value}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

function Dashboard() {
  const [period, setPeriod] = useState<PeriodValue>(DEFAULT_PERIOD);
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const [{ data: receipts }, { count: patients }, { count: doctors }, { count: tests }] =
        await Promise.all([
          supabase
            .from("receipts")
            .select(
              "id,grand_total,paid_amount,due_amount,payment_status,created_at,receipt_items(test_name)",
            )
            .order("created_at", { ascending: false })
            .limit(500),
          supabase.from("patients").select("id", { count: "exact", head: true }),
          supabase.from("doctors").select("id", { count: "exact", head: true }),
          supabase.from("tests").select("id", { count: "exact", head: true }),
        ]);
      return {
        receipts: (receipts ?? []) as Receipt[],
        patients: patients ?? 0,
        doctors: doctors ?? 0,
        tests: tests ?? 0,
      };
    },
  });

  if (isLoading || !data) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="skeleton h-8 w-40" />
            <div className="skeleton h-4 w-56" />
          </div>
          <div className="skeleton h-10 w-36 rounded-xl" />
        </div>
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <div className="skeleton h-10 w-10 rounded-xl" />
              <div className="skeleton h-7 w-24" />
              <div className="skeleton h-4 w-32" />
            </div>
          ))}
        </div>
        <div className="flex justify-center py-8 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      </div>
    );
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const monthAgo = new Date(today);
  monthAgo.setDate(monthAgo.getDate() - 29);
  const prevMonthAgo = new Date(monthAgo);
  prevMonthAgo.setDate(prevMonthAgo.getDate() - 30);

  const match = periodMatcher(period);
  const receipts = data.receipts.filter((r) => match(r.created_at));

  const todays = data.receipts.filter((r) => new Date(r.created_at) >= today);
  const monthly = data.receipts.filter((r) => new Date(r.created_at) >= monthAgo);
  const prevMonthly = data.receipts.filter((r) => {
    const d = new Date(r.created_at);
    return d >= prevMonthAgo && d < monthAgo;
  });

  const totalIncome = receipts.reduce((s, r) => s + Number(r.paid_amount), 0);
  const todayIncome = todays.reduce((s, r) => s + Number(r.paid_amount), 0);
  const monthlyIncome = monthly.reduce((s, r) => s + Number(r.paid_amount), 0);
  const prevMonthlyIncome = prevMonthly.reduce((s, r) => s + Number(r.paid_amount), 0);
  const pendingDue = receipts.reduce((s, r) => s + Number(r.due_amount), 0);
  const paidCount = receipts.filter((r) => r.payment_status === "paid").length;
  const partialCount = receipts.filter((r) => r.payment_status === "partial").length;
  const unpaidCount = receipts.filter((r) => r.payment_status === "unpaid").length;

  const incomeGrowth =
    prevMonthlyIncome > 0
      ? Math.round(((monthlyIncome - prevMonthlyIncome) / prevMonthlyIncome) * 100)
      : 0;

  // Daily buckets across the selected period (latest 30 days with activity window)
  const dayMap = new Map<string, { day: string; income: number; patients: number }>();
  receipts.forEach((r) => {
    const key = r.created_at.slice(0, 10);
    let e = dayMap.get(key);
    if (!e) {
      e = {
        day: new Date(key + "T00:00:00").toLocaleDateString("en-US", {
          day: "2-digit",
          month: "short",
        }),
        income: 0,
        patients: 0,
      };
      dayMap.set(key, e);
    }
    e.income += Number(r.paid_amount);
    e.patients += 1;
  });
  const daily = [...dayMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-30)
    .map(([, v]) => v);

  const testCounts = new Map<string, number>();
  receipts.forEach((r) =>
    r.receipt_items?.forEach((i) =>
      testCounts.set(i.test_name, (testCounts.get(i.test_name) ?? 0) + 1),
    ),
  );
  const topTests = [...testCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }));

  const statusPie = [
    { name: "Paid", value: paidCount, color: STATUS_COLORS.Paid },
    { name: "Partial", value: partialCount, color: STATUS_COLORS.Partial },
    { name: "Unpaid", value: unpaidCount, color: STATUS_COLORS.Unpaid },
  ];


  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between animate-fade-in-up">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Showing <span className="font-semibold text-foreground">{periodLabel(period)}</span> —{" "}
            {receipts.length} receipt{receipts.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button asChild size="lg">
          <Link to="/new-receipt">
            <FilePlus className="h-4 w-4" />
            New Receipt
          </Link>
        </Button>
      </div>

      {/* Period Filter */}
      <div className="bg-card rounded-2xl border border-border p-4 shadow-[var(--shadow-card)]">
        <PeriodFilter value={period} onChange={setPeriod} />
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Users}
          label="Total Patients"
          value={data.patients.toString()}
          sub={`${data.doctors} doctors`}
          accent="blue"
          delay="delay-75"
        />
        <StatCard
          icon={ReceiptText}
          label="Receipts (period)"
          value={receipts.length.toString()}
          sub={`Today ${todays.length} · ${data.receipts.length} all time`}
          accent="blue"
          delay="delay-150"
        />

        <StatCard
          icon={Wallet}
          label="Monthly Income"
          value={money(monthlyIncome)}
          sub={`Today ${money(todayIncome)}`}
          accent="green"
          trend={incomeGrowth}
          delay="delay-225"
        />
        <StatCard
          icon={AlertCircle}
          label="Pending Due"
          value={money(pendingDue)}
          sub={`${unpaidCount + partialCount} open invoices`}
          accent="red"
          delay="delay-300"
        />
        <StatCard
          icon={TrendingUp}
          label="Income (period)"
          value={money(totalIncome)}
          accent="green"
          delay="delay-375"
        />
        <StatCard
          icon={Activity}
          label="Paid"
          value={paidCount.toString()}
          accent="green"
          delay="delay-450"
        />
        <StatCard
          icon={Activity}
          label="Partially Paid"
          value={partialCount.toString()}
          accent="yellow"
          delay="delay-525"
        />
        <StatCard
          icon={Activity}
          label="Unpaid"
          value={unpaidCount.toString()}
          accent="red"
          delay="delay-600"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-4 lg:grid-cols-3 animate-fade-in-up delay-300">
        <div className="lg:col-span-2 bg-card rounded-2xl border border-border p-6 shadow-[var(--shadow-card)]">
          <div className="mb-4">
            <h3 className="font-semibold text-foreground">Daily Income</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Revenue trend · {periodLabel(period)}</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily}>
                <defs>
                  <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: "#94A3B8" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fontSize: 11, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="income"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fill="url(#incomeGradient)"
                  dot={false}
                  activeDot={{ r: 4, fill: "#2563EB" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card rounded-2xl border border-border p-6 shadow-[var(--shadow-card)]">
          <div className="mb-4">
            <h3 className="font-semibold text-foreground">Payment Status</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{periodLabel(period)}</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusPie}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {statusPie.map((s, i) => (
                    <Cell key={i} fill={s.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => [v, "receipts"]} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-4 lg:grid-cols-3 animate-fade-in-up delay-450">
        <div className="lg:col-span-2 bg-card rounded-2xl border border-border p-6 shadow-[var(--shadow-card)]">
          <div className="mb-4">
            <h3 className="font-semibold text-foreground">Most Popular Tests</h3>
            <p className="text-xs text-muted-foreground mt-0.5">By order frequency</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topTests} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: "#94A3B8" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={140}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill="#10B981" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card rounded-2xl border border-border p-6 shadow-[var(--shadow-card)]">
          <div className="mb-4">
            <h3 className="font-semibold text-foreground">Daily Patients</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{periodLabel(period)}</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: "#94A3B8" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#94A3B8" }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="patients" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub?: string;
  accent: "blue" | "green" | "yellow" | "red";
  trend?: number;
  delay?: string;
}

const accentMap = {
  blue: {
    bg: "bg-blue-50 dark:bg-blue-900/20",
    icon: "text-blue-600 dark:text-blue-400",
    grad: "from-blue-500 to-blue-600",
  },
  green: {
    bg: "bg-emerald-50 dark:bg-emerald-900/20",
    icon: "text-emerald-600 dark:text-emerald-400",
    grad: "from-emerald-500 to-emerald-600",
  },
  yellow: {
    bg: "bg-amber-50 dark:bg-amber-900/20",
    icon: "text-amber-600 dark:text-amber-400",
    grad: "from-amber-500 to-amber-600",
  },
  red: {
    bg: "bg-red-50 dark:bg-red-900/20",
    icon: "text-red-600 dark:text-red-400",
    grad: "from-red-500 to-red-600",
  },
};

function StatCard({ icon: Icon, label, value, sub, accent, trend, delay = "" }: StatCardProps) {
  const { bg, icon } = accentMap[accent];
  return (
    <div
      className={`bg-card rounded-2xl border border-border p-5 shadow-[var(--shadow-card)] hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 animate-fade-in-up ${delay}`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`h-10 w-10 rounded-xl grid place-items-center ${bg}`}>
          <Icon className={`h-5 w-5 ${icon}`} />
        </div>
        {trend !== undefined && (
          <div
            className={`flex items-center gap-1 text-xs font-semibold rounded-full px-2 py-0.5 ${
              trend >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
            }`}
          >
            {trend >= 0 ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <div className="text-2xl font-bold text-foreground tabular-nums tracking-tight">{value}</div>
      <div className="text-xs font-medium text-muted-foreground mt-0.5 uppercase tracking-wide">
        {label}
      </div>
      {sub && <div className="text-[11px] text-muted-foreground/70 mt-1">{sub}</div>}
    </div>
  );
}
