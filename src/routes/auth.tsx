import kdcLogo from "@/assets/kdc-logo.png.asset.json";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2, Shield, Zap, Heart, Lock, Mail, User, Eye, EyeOff } from "lucide-react";
import { CENTER } from "@/lib/format";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
  head: () => ({
    meta: [
      { title: "Sign in — Kanti Diagnostic Centre" },
      { name: "description", content: "Sign in to Kanti Diagnostic Centre diagnostic center management system." },
      { name: "robots", content: "noindex" },
    ],
  }),
});

function AuthPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"signin" | "signup" | "forgot">("signin");
  const [showPassword, setShowPassword] = useState(false);
  const [info, setInfo] = useState("");


  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/", replace: true });
    });
  }, [navigate]);

  async function handleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: String(f.get("email") || ""),
        password: String(f.get("password") || ""),
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["session"] });
      toast.success("Welcome back");
      navigate({ to: "/", replace: true });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An error occurred during sign in");
    } finally {
      setLoading(false);
    }
  }

  async function handleSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: String(f.get("email") || ""),
        password: String(f.get("password") || ""),
        options: {
          emailRedirectTo: window.location.origin,
          data: { name: String(f.get("name") || "") },
        },
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      if (!data.session) {
        setInfo("Account created. Check your email and click the activation link to sign in.");
        toast.success("Confirmation email sent");
        setActiveTab("signin");
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["session"] });
      toast.success("Account created. Signing you in…");
      navigate({ to: "/", replace: true });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An error occurred during sign up");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(String(f.get("email") || ""), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      setInfo("Password reset link sent. Check your email inbox.");
      toast.success("Reset email sent");
      setActiveTab("signin");
    } finally {
      setLoading(false);
    }
  }


  const features = [
    { icon: Zap, text: "Instant receipt generation" },
    { icon: Heart, text: "Patient history tracking" },
    { icon: Shield, text: "Secure role-based access" },
  ];

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      {/* Left Panel — Branding */}
      <div
        className="hidden lg:flex flex-col justify-between p-12 relative overflow-hidden text-white"
        style={{
          background: "linear-gradient(150deg, #1E3A8A 0%, #1D4ED8 40%, #2563EB 70%, #3B82F6 100%)",
        }}
      >
        {/* Background Decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/5 blur-3xl" />
          <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-blue-400/10 blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] rounded-full bg-white/[0.03] border border-white/10" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-[400px] rounded-full bg-white/[0.03] border border-white/10" />
        </div>

        {/* Logo */}
        <div className="relative flex items-center gap-3 animate-fade-in">
          <div className="h-12 w-12 rounded-2xl bg-white grid place-items-center backdrop-blur-sm border border-white/20 overflow-hidden">
            <img src={kdcLogo.url} alt="Kanti Diagnostic Centre logo" className="h-9 w-9 object-contain" />
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight">Kanti Diagnostic Centre</div>
            <div className="text-blue-200 text-xs font-medium">Diagnostic Center Suite</div>
          </div>
        </div>

        {/* Hero Text */}
        <div className="relative animate-fade-in-up delay-150">
          <h1 className="text-4xl font-bold leading-tight mb-4">
            Modern billing for modern diagnostic centers.
          </h1>
          <p className="text-blue-100/85 text-base leading-relaxed max-w-md mb-8">
            Fast receipt creation, live totals, partial payments, patient history, and admin
            analytics — all in one elegant platform.
          </p>
          {/* Feature Pills */}
          <div className="flex flex-wrap gap-3">
            {features.map(({ icon: Icon, text }) => (
              <div
                key={text}
                className="flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/15 px-4 py-2 text-sm font-medium"
              >
                <Icon className="h-3.5 w-3.5 text-blue-200" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Center Info Footer */}
        <div className="relative animate-fade-in delay-300">
          <div className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-4">
            <div className="text-xs font-semibold text-blue-200 uppercase tracking-wide mb-1">
              Powered by
            </div>
            <div className="font-bold text-white">{CENTER.name}</div>
            <div className="text-sm text-blue-100/70 mt-0.5">{CENTER.address}</div>
          </div>
        </div>
      </div>

      {/* Right Panel — Auth Form */}
      <div className="flex items-center justify-center p-6 bg-background animate-fade-in">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div className="h-10 w-10 rounded-xl grid place-items-center bg-white overflow-hidden">

              <img src={kdcLogo.url} alt="Kanti Diagnostic Centre logo" className="h-8 w-8 object-contain" />
            </div>
            <div className="text-lg font-bold">Kanti Diagnostic Centre</div>
          </div>

          {/* Card */}
          <div className="bg-card rounded-3xl border border-border shadow-[var(--shadow-elegant)] p-8">
            {/* Header */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-foreground tracking-tight">
                {activeTab === "signup"
                  ? "Create your account"
                  : activeTab === "forgot"
                    ? "Reset your password"
                    : "Welcome back"}
              </h2>
              <p className="text-muted-foreground text-sm mt-1">
                {activeTab === "signup"
                  ? "New accounts get receptionist access after email activation."
                  : activeTab === "forgot"
                    ? "We'll email you a secure link to set a new password."
                    : "Sign in to your Kanti Diagnostic Centre account to continue."}
              </p>
            </div>

            {info && (
              <div className="mb-5 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-foreground">
                {info}
              </div>
            )}

            <div className="flex rounded-xl bg-secondary p-1 mb-6">
              {(["signin", "signup"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab);
                    setInfo("");
                  }}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-150 ${
                    activeTab === tab
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab === "signin" ? "Sign in" : "Create account"}
                </button>
              ))}
            </div>

            {/* Forgot Password Form */}
            {activeTab === "forgot" && (
              <form onSubmit={handleForgot} className="space-y-5 animate-fade-in">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">Email address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      name="email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      className="pl-10"
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full h-11 text-base" disabled={loading}>
                  {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Send reset link
                </Button>
                <button
                  type="button"
                  onClick={() => setActiveTab("signin")}
                  className="w-full text-sm text-muted-foreground hover:text-foreground"
                >
                  Back to sign in
                </button>
              </form>
            )}


            {/* Sign In Form */}
            {activeTab === "signin" && (
              <form onSubmit={handleSignIn} className="space-y-5 animate-fade-in">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">Email address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="flex justify-end -mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("forgot");
                      setInfo("");
                    }}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <Button type="submit" className="w-full h-11 text-base" disabled={loading}>
                  {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Sign in to Kanti Diagnostic Centre
                </Button>

              </form>
            )}

            {/* Sign Up Form */}
            {activeTab === "signup" && (
              <form onSubmit={handleSignUp} className="space-y-5 animate-fade-in">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">Full name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input name="name" required placeholder="Dr. John Smith" className="pl-10" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">Email address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      name="email"
                      type="email"
                      required
                      placeholder="admin@example.com"
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      placeholder="Min. 6 characters"
                      className="pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <Button type="submit" className="w-full h-11 text-base" disabled={loading}>
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Shield className="mr-2 h-4 w-4" />
                  )}
                  Create Admin Account
                </Button>
              </form>
            )}
          </div>

          <p className="text-center text-xs text-muted-foreground mt-6">
            Secured by Supabase · Kanti Diagnostic Centre v1.0
          </p>
        </div>
      </div>
    </div>
  );
}
