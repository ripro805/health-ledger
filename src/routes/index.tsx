import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useSession } from "@/lib/session";
import kdcLogo from "@/assets/kdc-logo.png.asset.json";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  const { data } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (data === undefined) return;
    if (!data.user) navigate({ to: "/auth", replace: true });
    else if (data.role === "super_admin") navigate({ to: "/dashboard", replace: true });
    else navigate({ to: "/new-receipt", replace: true });
  }, [data, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="relative h-24 w-24 grid place-items-center">
        <span className="absolute inset-0 rounded-full border-2 border-primary/15" />
        <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-primary animate-spin [animation-duration:1.4s]" />
        <span className="absolute inset-0 rounded-full bg-primary/10 blur-xl animate-pulse" />
        <img src={kdcLogo.url} alt="Kanti Diagnostic Centre logo" className="relative h-14 w-14 object-contain" />
      </div>
    </div>
  );
}
