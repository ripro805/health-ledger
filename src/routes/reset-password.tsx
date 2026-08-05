import kdcLogo from "@/assets/kdc-logo.png.asset.json";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { changeOwnPassword } from "@/lib/auth.functions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2, Lock } from "lucide-react";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
  head: () => ({
    meta: [
      { title: "Change password — Kanti Diagnostic Centre" },
      {
        name: "description",
        content: "Set a new password for your Kanti Diagnostic Centre staff account.",
      },
      { property: "og:title", content: "Change password — Kanti Diagnostic Centre" },
      {
        property: "og:description",
        content: "Set a new password for your Kanti Diagnostic Centre staff account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const next = String(f.get("password") || "");
    if (next !== String(f.get("confirm") || "")) {
      toast.error("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      await changeOwnPassword({
        data: { currentPassword: String(f.get("current") || ""), newPassword: next },
      });
      toast.success("Password updated");
      navigate({ to: "/", replace: true });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not update password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid place-items-center bg-background p-6">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-8 justify-center">
          <img
            src={kdcLogo.url}
            alt="Kanti Diagnostic Centre logo"
            className="h-10 w-10 object-contain"
          />
          <div className="text-lg font-bold">Kanti Diagnostic Centre</div>
        </div>
        <div className="bg-card rounded-3xl border border-border shadow-[var(--shadow-elegant)] p-8">
          <h1 className="text-2xl font-bold tracking-tight">Change your password</h1>
          <p className="text-muted-foreground text-sm mt-1 mb-6">
            Enter your current password and choose a new one.
          </p>
          <form onSubmit={handleSubmit} className="space-y-5">
            {[
              { name: "current", label: "Current password", min: 1 },
              { name: "password", label: "New password", min: 6 },
              { name: "confirm", label: "Confirm new password", min: 6 },
            ].map((field) => (
              <div className="space-y-2" key={field.name}>
                <label className="text-sm font-semibold text-foreground">{field.label}</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    name={field.name}
                    type="password"
                    required
                    minLength={field.min}
                    placeholder="••••••••"
                    className="pl-10"
                  />
                </div>
              </div>
            ))}
            <Button type="submit" className="w-full h-11 text-base" disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Update password
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
