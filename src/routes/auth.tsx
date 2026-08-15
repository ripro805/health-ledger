import kdcLogoUrl from "@/assets/IMG_4028.PNG";
import bgImageUrl from "@/assets/MEDICAL-CLINICS-MOB.jpg";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { signIn, signUp, getCurrentUser } from "@/lib/auth.functions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2, Lock, Mail, User, Eye, EyeOff, MapPin, Phone, Shield } from "lucide-react";
import { CENTER } from "@/lib/format";
import { DeveloperDialog } from "@/components/developer-dialog";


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
  const [showResend, setShowResend] = useState(false);
  const [resendEmail, setResendEmail] = useState("");


  useEffect(() => {
    getCurrentUser().then((u) => {
      if (u) navigate({ to: "/", replace: true });
    });
  }, [navigate]);

  async function handleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setLoading(true);
    try {
      await signIn({
        data: {
          email: String(f.get("email") || ""),
          password: String(f.get("password") || ""),
        },
      });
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
      await signUp({
        data: {
          name: String(f.get("name") || ""),
          email: String(f.get("email") || ""),
          password: String(f.get("password") || ""),
        },
      });
      toast.success("Account created. Check your email for an activation link before signing in.");
      setActiveTab("signin");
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
      const { requestPasswordReset } = await import("@/lib/tokens.functions");
      await requestPasswordReset({ data: { email: String(f.get("email") || "") } });
      setInfo("If an account exists, a password reset link has been sent to that email.");
      toast.success("Password reset link sent (if the account exists)");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not request password reset");
    } finally {
      setLoading(false);
    }
  }



  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      {/* Left Panel — Background Image */}
      <div className="hidden lg:block relative overflow-hidden">
        <img
          src={bgImageUrl}
          alt="Kanti Diagnostic Centre"
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Dark overlay for readability */}
        <div className="absolute inset-0 bg-black/40" />
        {/* Developer info */}
        <div className="absolute top-8 right-8 z-10">
          <DeveloperDialog />
        </div>
        {/* Logo + Name overlay */}

        <div className="absolute top-8 left-8 flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-white grid place-items-center shadow-lg overflow-hidden shrink-0">
            <img src={kdcLogoUrl} alt="Kanti Diagnostic Centre logo" className="h-10 w-10 object-contain" />
          </div>
          <div>
            <div className="text-white text-lg font-bold tracking-tight drop-shadow">Kanti Diagnostic Centre</div>
            <div className="text-white/75 text-xs">Diagnostic Center Suite</div>
          </div>
        </div>
        {/* Address + Phone at bottom */}
        <div className="absolute bottom-8 left-8 right-8">
          <div className="rounded-2xl bg-black/40 backdrop-blur-sm border border-white/15 p-4 space-y-2">
            <div className="flex items-start gap-2 text-white/90 text-sm">
              <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-white/70" />
              <span>{CENTER.address}</span>
            </div>
            <div className="flex items-center gap-2 text-white/90 text-sm">
              <Phone className="h-4 w-4 shrink-0 text-white/70" />
              <span>{CENTER.phone}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel — Auth Form */}
      <div className="relative flex items-center justify-center p-6 bg-background animate-fade-in">
        <div className="lg:hidden absolute top-5 right-5 z-10 [&_button]:border-border [&_button]:bg-secondary [&_button]:text-foreground [&_svg]:text-foreground">
          <DeveloperDialog />
        </div>
        <div className="w-full max-w-md">

          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div className="h-10 w-10 rounded-xl grid place-items-center bg-white overflow-hidden">

              <img src={kdcLogoUrl} alt="Kanti Diagnostic Centre logo" className="h-8 w-8 object-contain" />
            </div>
            <div className="text-lg font-bold">Kanti Diagnostic Centre</div>
          </div>

          {/* Card */}
          <div className="bg-card rounded-3xl border border-border shadow-(--shadow-elegant) p-8">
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
                  ? "New accounts get receptionist access immediately."
                  : activeTab === "forgot"
                    ? "Your Super Admin can set a new password for you."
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
                <Button type="submit" className="w-full h-11 text-base">
                  How do I reset?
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
                {/* Resend activation toggle */}
                <div className="text-right -mt-1">
                  <button
                    type="button"
                    onClick={() => setShowResend((s) => !s)}
                    className="text-sm text-muted-foreground hover:underline"
                  >
                    Resend activation email
                  </button>
                </div>
                {showResend && (
                  <form
                    onSubmit={async (ev) => {
                      ev.preventDefault();
                      try {
                        const { requestActivation } = await import("@/lib/tokens.functions");
                        await requestActivation({ data: { email: resendEmail } });
                        toast.success("If a pending account exists, an activation email was sent.");
                        setShowResend(false);
                        setResendEmail("");
                      } catch (err: unknown) {
                        toast.error(err instanceof Error ? err.message : "Could not send activation email");
                      }
                    }}
                    className="space-y-3"
                  >
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-foreground">Email address</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          value={resendEmail}
                          onChange={(e) => setResendEmail(e.target.value)}
                          name="resendEmail"
                          type="email"
                          required
                          placeholder="you@example.com"
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button type="submit" className="h-9">Send activation</Button>
                      <Button type="button" variant="ghost" onClick={() => setShowResend(false)} className="h-9">Cancel</Button>
                    </div>
                  </form>
                )}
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
                  Create account
                </Button>
              </form>
            )}
          </div>

          <p className="text-center text-xs text-muted-foreground mt-6">
            Secure staff access · Kanti Diagnostic Centre v1.0
          </p>
        </div>
      </div>
    </div>
  );
}
