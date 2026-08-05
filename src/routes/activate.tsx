import kdcLogoUrl from "@/assets/IMG_4028.PNG";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { activateAccount } from "@/lib/tokens.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/activate")({
  component: ActivatePage,
});

function ActivatePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      const params = new URLSearchParams(window.location.search);
      const token = params.get("token");
      if (!token) {
        toast.error("Missing activation token");
        navigate({ to: "/auth", replace: true });
        return;
      }
      try {
        await activateAccount({ data: { token } });
        toast.success("Account activated — you may now sign in");
        navigate({ to: "/auth", replace: true });
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Could not activate account");
        navigate({ to: "/auth", replace: true });
      } finally {
        setLoading(false);
      }
    })();
  }, [navigate]);

  return (
    <div className="min-h-screen grid place-items-center bg-background p-6">
      <div className="w-full max-w-md text-center">
        <img src={kdcLogoUrl} alt="logo" className="mx-auto h-12 w-12 mb-6" />
        <h1 className="text-xl font-semibold">Activating…</h1>
        <p className="text-sm text-muted-foreground mt-2">Please wait while we activate your account.</p>
      </div>
    </div>
  );
}
