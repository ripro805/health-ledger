import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Loader2, Stethoscope } from "lucide-react";
import { CENTER } from "@/lib/format";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
  head: () => ({
    meta: [
      { title: "Sign in — MediBill" },
      { name: "description", content: "Sign in to MediBill diagnostic center management system." },
      { name: "robots", content: "noindex" },
    ],
  }),
});

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [noUsersYet, setNoUsersYet] = useState<boolean | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/", replace: true });
    });
    supabase.from("user_roles").select("id", { count: "exact", head: true }).then(({ count }) => {
      setNoUsersYet((count ?? 0) === 0);
    });
  }, [navigate]);

  async function handleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(f.get("email") || ""),
      password: String(f.get("password") || ""),
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Welcome back");
    navigate({ to: "/", replace: true });
  }

  async function handleSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: String(f.get("email") || ""),
      password: String(f.get("password") || ""),
      options: {
        emailRedirectTo: window.location.origin,
        data: { name: String(f.get("name") || "") },
      },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Admin account created. Signing you in…");
    navigate({ to: "/", replace: true });
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <div className="hidden lg:flex flex-col justify-between p-12 text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-white/15 grid place-items-center backdrop-blur">
            <Stethoscope className="h-6 w-6" />
          </div>
          <div className="text-xl font-bold">MediBill</div>
        </div>
        <div>
          <h1 className="text-4xl font-bold leading-tight">Modern billing for modern diagnostic centers.</h1>
          <p className="mt-4 text-white/85 max-w-md">Fast receipt creation, live totals, partial payments, patient history, and admin analytics — all in one place.</p>
        </div>
        <div className="text-sm text-white/70">
          <div className="font-semibold text-white">{CENTER.name}</div>
          <div>{CENTER.address}</div>
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">Sign in</CardTitle>
            <CardDescription>
              {noUsersYet
                ? "No admin exists yet — create the first account. It will become Super Admin."
                : "Enter your credentials to continue"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue={noUsersYet ? "signup" : "signin"}>
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="signin">Sign in</TabsTrigger>
                <TabsTrigger value="signup" disabled={noUsersYet === false}>
                  First-time setup
                </TabsTrigger>
              </TabsList>
              <TabsContent value="signin">
                <form onSubmit={handleSignIn} className="space-y-4 pt-4">
                  <div className="space-y-2"><Label>Email</Label><Input name="email" type="email" required autoComplete="email" /></div>
                  <div className="space-y-2"><Label>Password</Label><Input name="password" type="password" required autoComplete="current-password" /></div>
                  <Button className="w-full" disabled={loading}>{loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Sign in</Button>
                </form>
              </TabsContent>
              <TabsContent value="signup">
                <form onSubmit={handleSignUp} className="space-y-4 pt-4">
                  <div className="space-y-2"><Label>Full name</Label><Input name="name" required /></div>
                  <div className="space-y-2"><Label>Email</Label><Input name="email" type="email" required /></div>
                  <div className="space-y-2"><Label>Password</Label><Input name="password" type="password" required minLength={6} /></div>
                  <Button className="w-full" disabled={loading}>{loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create admin & continue</Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
